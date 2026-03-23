const hre = require("hardhat");

async function main() {
  console.log("Deploying ReliefFund contract...");

  const ReliefFund = await hre.ethers.getContractFactory("ReliefFund");
  const reliefFund = await ReliefFund.deploy();

  await reliefFund.waitForDeployment();

  const address = await reliefFund.getAddress();
  console.log("ReliefFund deployed to:", address);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
