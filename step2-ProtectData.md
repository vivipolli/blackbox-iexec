🛡️ Protect Data [​](#🛡️-protect-data)
=======================================

> Reading time: 6 minutes

Time to get practical [​](#time-to-get-practical)
-------------------------------------------------

Follow Alice as she learns how to protect her data using DataProtector on Bob's dApp, the developer tool for protecting data creation and management.

**Protected data** refers to encrypted data that remains confidential throughout its entire lifecycle - during storage, transfer and processing.

DataProtector, Key Features [​](#dataprotector-key-features)
------------------------------------------------------------

DataProtector is a developer tool built on top of our technology. It helps developers easily add data protection, management, and monetization features to their DApp with these key features:

*   🔐 **Data Privacy and Security**
    
    Uses end-to-end encryption and decentralized storage ([IPFS](https://ipfs.tech/) or [AR.io](https://ar.io/)) to ensure protection and confidentiality, leveraging advanced confidential computing technology.
    
*   🎮 **Dynamic Access Management**
    
    Allows users to manage access, enabling flexible control and monetization of data assets.
    
*   🔌 **Seamless iApp Integration**
    
    Features an SDK for easy integration into your DApp, enhancing functionality and user experience.
    

Create protected data [​](#create-protected-data)
-------------------------------------------------

Connect Your Wallet [(Arbitrum One)](https://chainlist.org/chain/42161) :

Connect Wallet

You will sign three things:

1.  A transaction to create the protected data
2.  A message signature to prove your identity to the SMS

Protect Data

What Happened Under the Hood [​](#what-happened-under-the-hood)
---------------------------------------------------------------

You won't believe how easy it is to protect your data with DataProtector. Just a few lines of code, and you're done!

To use it, simply call the `protectData` method from the **DataProtector SDK** with two arguments.

*   The data object to be protected (can contain text, files, JSON data etc.)
*   The name of the protected data

ts

    const { address: protectedDataAddress } = await dataProtectorCore.protectData({
      name: 'myEmail',
      data: {
        email: 'example@gmail.com',
      },
    });

For this tutorial, you can try out the code directly in our interactive CodeSandbox demo [try the interactive DataProtector sandbox](https://codesandbox.io/p/github/iExecBlockchainComputing/dataprotector-sandbox/main?file=%2Fsrc%2FApp.tsx&preventWorkspaceRedirect=true). Here's a quick overview of what happened when you clicked the **Protect Data** button:

![DataProtector workflow diagram showing the 4-step process: SDK called, data encrypted with symmetric key, protected data address returned to user, and protected data encrypted and stored on decentralized storage](/assets/dataprotector_light.C7cOPQYo.png)![DataProtector workflow diagram showing the 4-step process: SDK called, data encrypted with symmetric key, protected data address returned to user, and protected data encrypted and stored on decentralized storage](/assets/dataprotector_dark.jYqkLkVz.png)

1The DataProtector SDK is called

2DataProtector encrypts the data with a symmetric key

3iExec's protocol stores the encrypted data on IPFS

4iExec's protocol stores the symmetric key in a secure enclave (TEE) in the Secret Management Service

5The DataProtector smart contract is used to establish data ownership as an NFT

6The system returns the protected data address to the user

How to Install and Use DataProtector [​](#how-to-install-and-use-dataprotector)
-------------------------------------------------------------------------------

Decentralized confidential computing might sound complex, but we've made it simple through our developer tools.

**1\. Install the Developer Tool**

Run the install command:

npmyarnpnpmbun

sh

    npm install @iexec/dataprotector

sh

    yarn add @iexec/dataprotector

sh

    pnpm add @iexec/dataprotector

sh

    bun add @iexec/dataprotector

**2\. Import and Initialize it in your project**

Import the tool

ts

    import { Address, IExecDataProtector } from '@iexec/dataprotector';

Create a new instance and call the methods you need.

ts

    const { address: protectedDataAddress } = await dataProtectorCore.protectData({
      name: 'myEmail',
      data: {
        email: 'example@gmail.com',
      },
    });

Check out our [code sandbox](https://codesandbox.io/p/github/iExecBlockchainComputing/dataprotector-sandbox/main?file=%2Fsrc%2Fmain.tsx%3A18%2C7) for ready-to-use examples!

🎯 Key Takeaways [​](#🎯-key-takeaways)
---------------------------------------

*   🔒 **DataProtector** ensures data protection, management, and confidentiality
    
*   📦 **Protected Data** - DataProtector encrypts and stores data on decentralized storage such as [ar.io](https://ar.io) or [IPFS](https://ipfs.io)
    
*   ⛓️ **Ownership** iExec's protocol writes ownership on the blockchain and links it to your wallet
    
*   🔌 **Integration** is simple with our developer tools
    

In the next chapter, learn how to build, deploy, and run an iApp to process your protected data.