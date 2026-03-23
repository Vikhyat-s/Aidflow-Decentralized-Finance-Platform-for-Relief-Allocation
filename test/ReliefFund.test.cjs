const { expect } = require("chai");
const { ethers } = require("hardhat");
const {
  loadFixture,
} = require("@nomicfoundation/hardhat-toolbox/network-helpers");

async function deployFixture() {
  const [owner, requester, donor, other] = await ethers.getSigners();
  const ReliefFund = await ethers.getContractFactory("ReliefFund");
  const reliefFund = await ReliefFund.deploy();
  await reliefFund.waitForDeployment();

  return { reliefFund, owner, requester, donor, other };
}

async function createRequest(reliefFund, signer, overrides = {}) {
  const baseRequest = {
    title: "Flood Relief",
    description: "Immediate relief support required",
    location: "Assam, India",
    severity: 3,
    targetAmount: ethers.parseEther("10"),
    evidenceHash: "ipfs://aidflow-evidence",
    ...overrides,
  };

  await reliefFund
    .connect(signer)
    .createRequest(
      baseRequest.title,
      baseRequest.description,
      baseRequest.location,
      baseRequest.severity,
      baseRequest.targetAmount,
      baseRequest.evidenceHash,
    );

  return baseRequest;
}

describe("ReliefFund", function () {
  it("creates a request with validated metadata", async function () {
    const { reliefFund, requester } = await loadFixture(deployFixture);
    const request = await createRequest(reliefFund, requester);

    const stored = await reliefFund.getRequest(1);

    expect(stored.id).to.equal(1n);
    expect(stored.requester).to.equal(requester.address);
    expect(stored.title).to.equal(request.title);
    expect(stored.status).to.equal(0n);
    expect(stored.targetAmount).to.equal(request.targetAmount);
  });

  it("rejects invalid request creation input", async function () {
    const { reliefFund, requester } = await loadFixture(deployFixture);

    await expect(
      reliefFund
        .connect(requester)
        .createRequest("", "description", "location", 1, 1, ""),
    )
      .to.be.revertedWithCustomError(reliefFund, "EmptyField")
      .withArgs("title");

    await expect(
      reliefFund
        .connect(requester)
        .createRequest("title", "description", "location", 1, 0, ""),
    ).to.be.revertedWithCustomError(reliefFund, "InvalidTargetAmount");
  });

  it("enforces owner-only approval and rejection", async function () {
    const { reliefFund, requester, other } = await loadFixture(deployFixture);
    await createRequest(reliefFund, requester);

    await expect(reliefFund.connect(other).approveRequest(1)).to.be.reverted;
    await expect(reliefFund.connect(other).rejectRequest(1)).to.be.reverted;

    await expect(reliefFund.approveRequest(1))
      .to.emit(reliefFund, "RequestStatusUpdated")
      .withArgs(1, 0, 1);
  });

  it("blocks zero-value, over-target, and non-approved donations", async function () {
    const { reliefFund, requester, donor } = await loadFixture(deployFixture);
    const request = await createRequest(reliefFund, requester, {
      targetAmount: ethers.parseEther("2"),
    });

    await expect(
      reliefFund.connect(donor).donate(1, { value: ethers.parseEther("1") }),
    )
      .to.be.revertedWithCustomError(reliefFund, "RequestNotApproved")
      .withArgs(1);

    await reliefFund.approveRequest(1);

    await expect(
      reliefFund.connect(donor).donate(1, { value: 0 }),
    ).to.be.revertedWithCustomError(
      reliefFund,
      "DonationMustBeGreaterThanZero",
    );

    await expect(
      reliefFund.connect(donor).donate(1, { value: ethers.parseEther("3") }),
    )
      .to.be.revertedWithCustomError(reliefFund, "DonationExceedsTarget")
      .withArgs(1, request.targetAmount);
  });

  it("marks a request as funded when the target is reached", async function () {
    const { reliefFund, requester, donor } = await loadFixture(deployFixture);
    await createRequest(reliefFund, requester, {
      targetAmount: ethers.parseEther("1"),
    });

    await reliefFund.approveRequest(1);

    await expect(
      reliefFund.connect(donor).donate(1, { value: ethers.parseEther("1") }),
    )
      .to.emit(reliefFund, "DonationReceived")
      .withArgs(
        1,
        donor.address,
        ethers.parseEther("1"),
        ethers.parseEther("1"),
      );

    const stored = await reliefFund.getRequest(1);
    expect(stored.status).to.equal(3n);
    expect(stored.raisedAmount).to.equal(ethers.parseEther("1"));
  });

  it("supports partial disbursement once approved and blocks repeat disbursement", async function () {
    const { reliefFund, requester, donor } = await loadFixture(deployFixture);
    await createRequest(reliefFund, requester, {
      targetAmount: ethers.parseEther("5"),
    });

    await reliefFund.approveRequest(1);
    await reliefFund
      .connect(donor)
      .donate(1, { value: ethers.parseEther("2") });

    await expect(reliefFund.disburseFunds(1))
      .to.emit(reliefFund, "FundsDisbursed")
      .withArgs(1, requester.address, ethers.parseEther("2"));

    const stored = await reliefFund.getRequest(1);
    expect(stored.status).to.equal(4n);
    expect(stored.raisedAmount).to.equal(0n);

    await expect(reliefFund.disburseFunds(1))
      .to.be.revertedWithCustomError(
        reliefFund,
        "RequestNotEligibleForDisbursement",
      )
      .withArgs(1);
  });
});
