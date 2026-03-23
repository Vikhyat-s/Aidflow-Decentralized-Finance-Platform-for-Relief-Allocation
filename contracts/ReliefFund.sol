// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract ReliefFund is Ownable, ReentrancyGuard {
    enum Status {
        Pending,
        Approved,
        Rejected,
        Funded,
        Completed
    }

    enum Severity {
        Low,
        Medium,
        High,
        Critical
    }

    struct Request {
        uint256 id;
        address payable requester;
        string title;
        string description;
        string location;
        Severity severity;
        uint256 targetAmount;
        uint256 raisedAmount;
        Status status;
        uint256 timestamp;
        string evidenceHash;
    }

    struct Donation {
        uint256 requestId;
        address donor;
        uint256 amount;
        uint256 timestamp;
    }

    error InvalidRequestId(uint256 requestId);
    error EmptyField(string fieldName);
    error InvalidTargetAmount();
    error RequestNotPending(uint256 requestId);
    error RequestNotApproved(uint256 requestId);
    error RequestNotEligibleForDisbursement(uint256 requestId);
    error DonationMustBeGreaterThanZero();
    error DonationExceedsTarget(uint256 requestId, uint256 remainingAmount);
    error RequestAlreadyFunded(uint256 requestId);
    error NoFundsToDisburse(uint256 requestId);
    error TransferFailed();

    uint256 public requestCount;
    mapping(uint256 => Request) private requests;
    mapping(address => uint256[]) private userRequests;
    Donation[] private donations;

    event RequestCreated(
        uint256 indexed id,
        address indexed requester,
        string title,
        uint256 targetAmount,
        Severity severity
    );
    event RequestStatusUpdated(
        uint256 indexed id,
        Status previousStatus,
        Status newStatus
    );
    event DonationReceived(
        uint256 indexed id,
        address indexed donor,
        uint256 amount,
        uint256 totalRaised
    );
    event FundsDisbursed(
        uint256 indexed id,
        address indexed recipient,
        uint256 amount
    );

    constructor() Ownable(msg.sender) {}

    function createRequest(
        string memory title,
        string memory description,
        string memory location,
        Severity severity,
        uint256 targetAmount,
        string memory evidenceHash
    ) external {
        _requireNonEmpty(title, "title");
        _requireNonEmpty(description, "description");
        _requireNonEmpty(location, "location");

        if (targetAmount == 0) {
            revert InvalidTargetAmount();
        }

        requestCount += 1;

        Request storage newRequest = requests[requestCount];
        newRequest.id = requestCount;
        newRequest.requester = payable(msg.sender);
        newRequest.title = title;
        newRequest.description = description;
        newRequest.location = location;
        newRequest.severity = severity;
        newRequest.targetAmount = targetAmount;
        newRequest.raisedAmount = 0;
        newRequest.status = Status.Pending;
        newRequest.timestamp = block.timestamp;
        newRequest.evidenceHash = evidenceHash;

        userRequests[msg.sender].push(requestCount);

        emit RequestCreated(requestCount, msg.sender, title, targetAmount, severity);
    }

    function approveRequest(uint256 requestId) external onlyOwner {
        Request storage request = _getExistingRequest(requestId);
        if (request.status != Status.Pending) {
            revert RequestNotPending(requestId);
        }

        _updateStatus(request, Status.Approved);
    }

    function rejectRequest(uint256 requestId) external onlyOwner {
        Request storage request = _getExistingRequest(requestId);
        if (request.status != Status.Pending) {
            revert RequestNotPending(requestId);
        }

        _updateStatus(request, Status.Rejected);
    }

    function donate(uint256 requestId) external payable {
        Request storage request = _getExistingRequest(requestId);
        if (request.status != Status.Approved) {
            revert RequestNotApproved(requestId);
        }
        if (msg.value == 0) {
            revert DonationMustBeGreaterThanZero();
        }

        uint256 remainingAmount = request.targetAmount - request.raisedAmount;
        if (remainingAmount == 0) {
            revert RequestAlreadyFunded(requestId);
        }
        if (msg.value > remainingAmount) {
            revert DonationExceedsTarget(requestId, remainingAmount);
        }

        request.raisedAmount += msg.value;
        donations.push(
            Donation({
                requestId: requestId,
                donor: msg.sender,
                amount: msg.value,
                timestamp: block.timestamp
            })
        );

        if (request.raisedAmount == request.targetAmount) {
            _updateStatus(request, Status.Funded);
        }

        emit DonationReceived(requestId, msg.sender, msg.value, request.raisedAmount);
    }

    function disburseFunds(uint256 requestId) external onlyOwner nonReentrant {
        Request storage request = _getExistingRequest(requestId);
        if (
            request.status != Status.Approved &&
            request.status != Status.Funded
        ) {
            revert RequestNotEligibleForDisbursement(requestId);
        }
        if (request.raisedAmount == 0) {
            revert NoFundsToDisburse(requestId);
        }

        uint256 amount = request.raisedAmount;
        request.raisedAmount = 0;
        _updateStatus(request, Status.Completed);

        (bool sent, ) = request.requester.call{value: amount}("");
        if (!sent) {
            revert TransferFailed();
        }

        emit FundsDisbursed(requestId, request.requester, amount);
    }

    function getRequest(uint256 requestId) external view returns (Request memory) {
        return _getExistingRequest(requestId);
    }

    function getAllRequests() external view returns (Request[] memory) {
        Request[] memory allRequests = new Request[](requestCount);
        for (uint256 i = 1; i <= requestCount; i++) {
            allRequests[i - 1] = requests[i];
        }
        return allRequests;
    }

    function getUserRequestIds(address requester) external view returns (uint256[] memory) {
        return userRequests[requester];
    }

    function getDonationCount() external view returns (uint256) {
        return donations.length;
    }

    function getDonation(uint256 donationIndex) external view returns (Donation memory) {
        return donations[donationIndex];
    }

    function _getExistingRequest(uint256 requestId) internal view returns (Request storage request) {
        if (requestId == 0 || requestId > requestCount) {
            revert InvalidRequestId(requestId);
        }
        return requests[requestId];
    }

    function _requireNonEmpty(string memory value, string memory fieldName) internal pure {
        if (bytes(value).length == 0) {
            revert EmptyField(fieldName);
        }
    }

    function _updateStatus(Request storage request, Status newStatus) internal {
        Status previousStatus = request.status;
        request.status = newStatus;
        emit RequestStatusUpdated(request.id, previousStatus, newStatus);
    }
}
