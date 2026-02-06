# Step-by-Step Guide to Building on iExec

### **STEP 1 - The front end**

If you need a frontend where end user will protect a Data with DataProtector, you can bootstrap one from our starter page. Next.js, React, or Vue.js, it’s up to you. 

The DataProtector tool, which enables builders to protect managed data, is already included. Take some time to explore how it’s implemented and how it works.

- [Starter page](https://docs.iex.ec/get-started/quick-start)

**OK,** your front-end is ready, you wanna now test it on Arbitrum Sepolia? Oh God, you need tokens, check our faucet link here to get some RLC needed for confidential computing tasks. Since you are on Arbitrum, you will need to bridge it from the Arbitrum bridge. 

- [iExec Faucet](https://explorer.iex.ec/arbitrum-mainnet/faucet)
- [Arbitrum Bridge](https://portal.arbitrum.io/bridge?sourceChain=sepolia&destinationChain=arbitrum-sepolia&tab=bridge&sanitized=true)

⚠️ **Things you need to keep in mind**

- You can check the Arbitrum Sepolia explorer [HERE](https://explorer.iex.ec/arbitrum-sepolia-testnet)
- if you don't want to use a starter, you can just install the Data Protector npm package in your project `npm install @iexec/dataprotector.` (you can check the code integration in our [Code SandBox](https://codesandbox.io/p/github/iExecBlockchainComputing/dataprotector-sandbox/main))
- If your project is not using protected data created by DataProtector, you can go directly to step two.
- Choose and declare the type of your protected data in your `protectData` function. This type must match the one expected by your iApp when retrieving the protected data for processing.
Everything you need to know about dataset types [here](https://docs.iex.ec/guides/manage-data/handle-schemas-dataset-types).

```jsx
// Simple Example
const dataSimple = {
email: dataToProtect,
};
```

- Since the Arbitrum deployment is early, you need to activate the experimental true in your DataProtector constructor instance.

```
 const dataProtector = new IExecDataProtector(provider, {
          allowExperimentalNetworks: true,
        });
```

### STEP 2 - IApp Building with iApp Generator

Okay, you've got a front-end now you need an iApp. 

You can quickly bootstrap a privacy-preserving application locally using the **IApp Generator**.

Install the package:
Check our documentation [here](https://docs.iex.ec/guides/build-iapp/deploy-&-run). 

```bash
npm install -g @iexec/iapp
```

Then, simply run:

```bash
iapp init
```

You can test you iApp before deploy it

```bash
iapp test
```

and you’re good to go!

You can **customize/build** your application however you like. Once you’re done, you can deploy it.

you can deploy your app with:

```bash
iapp deploy --chain arbitrum-sepolia-testnet
```

⚠️ **Things to keep in mind**

- Don’t forget to import your private key (with token) into the project if you want to be able to deploy your iApp.
- You can use the command:

```bash
iapp wallet import <your-private-key>
```

### Step 3: Manage Access of your protected data

You now have a frontend with DataProtector, capable of creating protected data, and an iExec application that can compute on this protected data.
The next step is to manage data access authorization using the `grantAccess` method.
This method allows you to authorize the iExec application you built to access the data, as well as to grant a user permission to use it.

⚠️ **Things to keep in mind**

- When you use DataProtector and the `grantAccess` method, orders are automatically deployed on the network.
However, if your project doesn’t use DataProtector or any protected data, you’ll need to manually publish your order using the iExec low-level SDK, please check the step 3.1 below

### Step 3.1: Deploy orders for an iApp that doesn’t use protected data

If your project doesn’t use protected data but relies on other types of data such as secrets, API keys, or external data [(check possible input type)](https://docs.iex.ec/guides/build-iapp/inputs) you’ll need to **publish an order** to make your iApp accessible and usable for your users.

[Please follow this documentation section.](https://docs.iex.ec/guides/use-iapp/run-iapp-without-ProtectedData) 

### Step 4: Run you iApp

**4.1 run your iApp with protected data.** 
Since DataProtector is managing everything for you, you don't need to interact with another SDK or low-level., Please follow this documentation below. 

https://docs.iex.ec/guides/use-iapp/run-iapp-with-ProtectedData

**4.2 run an iApp without protected data.** 

You can test and run your iApp directly in the CLI command tool, but for a smoother end-user experience, you need to integrate the interaction in your frontend using the SDK low-level. 

- To run an iApp without protected data, please use this doc [here](https://docs.iex.ec/guides/use-iapp/run-iapp-without-ProtectedData)
- iExec SDK low level for more granular control [here](https://github.com/iExecBlockchainComputing/iexec-sdk/blob/master/docs/README.md)

### Useful addresses you might need

```json
421614: {
    name: 'arbitrum-sepolia-testnet',
    prodWorkerpoolAddress: '0xB967057a21dc6A66A29721d96b8Aa7454B7c383F',
    dataProtectorSubgraph:
      'https://thegraph.arbitrum-sepolia-testnet.iex.ec/api/subgraphs/id/5YjRPLtjS6GH6bB4yY55Qg4HzwtRGQ8TaHtGf9UBWWd',
    ipfsGateway: 'https://ipfs-gateway.arbitrum-sepolia-testnet.iex.ec',
    ipfsUploadUrl: 'https://ipfs-upload.arbitrum-sepolia-testnet.iex.ec',
    isExperimental: true,
  },
  42161: {
    name: 'arbitrum-mainnet',
    prodWorkerpoolAddress: '0x2C06263943180Cc024dAFfeEe15612DB6e5fD248',
    dataProtectorSubgraph:
      'https://thegraph.arbitrum.iex.ec/api/subgraphs/id/Ep5zs5zVr4tDiVuQJepUu51e5eWYJpka624X4DMBxe3u',
    ipfsGateway: 'https://ipfs-gateway.arbitrum-mainnet.iex.ec',
    ipfsUploadUrl: 'https://ipfs-upload.arbitrum-mainnet.iex.ec',
  },
```