const fs = require("fs");
const path = require("path");

const artifactPath = path.join(
  __dirname,
  "..",
  "artifacts",
  "contracts",
  "ReliefFund.sol",
  "ReliefFund.json",
);
const outputPath = path.join(__dirname, "..", "src", "abi", "ReliefFund.json");

function main() {
  if (!fs.existsSync(artifactPath)) {
    throw new Error(
      `Artifact not found at ${artifactPath}. Run hardhat compile first.`,
    );
  }

  const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
  fs.writeFileSync(outputPath, JSON.stringify(artifact.abi, null, 2));
  console.log(`Exported ABI to ${outputPath}`);
}

main();
