import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  
  console.log("Deploying contracts with account:", deployer.address);
  console.log("Account balance:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)));

  const BlackboxGateway = await ethers.getContractFactory("BlackboxGateway");
  const gateway = await BlackboxGateway.deploy(deployer.address);
  await gateway.waitForDeployment();
  const gatewayAddress = await gateway.getAddress();
  
  console.log("BlackboxGateway deployed to:", gatewayAddress);

  const MockProtocol = await ethers.getContractFactory("MockProtocol");
  const protocol = await MockProtocol.deploy(gatewayAddress);
  await protocol.waitForDeployment();
  const protocolAddress = await protocol.getAddress();
  
  console.log("MockProtocol deployed to:", protocolAddress);

  console.log("\n=== Deployment Summary ===");
  console.log("BlackboxGateway:", gatewayAddress);
  console.log("MockProtocol:", protocolAddress);
  console.log("Oracle (deployer):", deployer.address);
  console.log("\nSave these addresses for your .env file!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
