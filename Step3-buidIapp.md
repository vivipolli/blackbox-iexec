🛠️ Build and deploy your first iApp [​](#🛠️-build-and-deploy-your-first-iapp)
===============================================================================

> Reading time 🕒 10 min

Time to build [​](#time-to-build)
---------------------------------

Build an iApp that can process protected data in a secure environment using the [iExec iApp generator tool](/references/iapp-generator). This tool helps you create, test and deploy iApp with just a few commands.

If you wanna explore and deep dive in the command-line tool. You can check the [iApp Generator](https://github.com/iExecBlockchainComputing/iapp/tree/main/cli) GitHub repository. Follow the instructions carefully for a smooth development experience.

📋 Prerequisites [​](#📋-prerequisites)
---------------------------------------

Before getting started, make sure you have the required tools installed. See the [iApp Generator Getting Started guide](/references/iapp-generator/getting-started) for detailed prerequisites and installation instructions.

INFO

Don't worry. All secrets used in this tutorial stay on your machine and aren't shared with anyone. You'll only need them to run the `iapp run` command.

🚀 Types of iApp you can build [​](#🚀-types-of-iapp-you-can-build)
-------------------------------------------------------------------

iExec enables you to build various types of Privacy-preserving applications. Here are some popular use cases:

### 📧 Web3Mail [​](#📧-web3mail)

Send privacy-preserving emails to registered Ethereum account holders without knowing or storing their email addresses. [Github](https://github.com/iExecBlockchainComputing/web3mail-sdk/tree/main/dapp) | [Documentation](/references/web3mail)

### 💬 Web3Telegram [​](#💬-web3telegram)

Send privacy-preserving Telegram messages without knowing or storing their Telegram handles. [Github](https://github.com/iExecBlockchainComputing/web3telegram-sdk/tree/main/dapp) | [Documentation](/references/web3telegram)

These are just a few examples, the possibilities are endless. Want to explore iApp Generator? Check out our [documentation](/references/iapp-generator) and see what you can build!

💾 Installation (Win / Mac / Linux) [​](#💾-installation-win-mac-linux)
-----------------------------------------------------------------------

First, you need to install the `iapp` package. Open your terminal and run:

npmyarnpnpmbun

sh

    npm i -g @iexec/iapp

sh

    yarn global add @iexec/iapp

sh

    pnpm add -g @iexec/iapp

sh

    bun add -g @iexec/iapp

You can check if the installation was successful by running:

sh

    #checking the version
    iapp --version
    
    #checking the available commands
    iapp --help

🛠️ Bootstrap your iApp [​](#🛠️-bootstrap-your-iapp)
-----------------------------------------------------

To initialize the working directory for developing your iApp, use the `iapp init` command. This command sets up the necessary project structure and files.

sh

    mkdir iexec-test
    cd iexec-test
    iapp init

You will be prompted with the following message:

Terminal

$ iapp init

✔

What is your project name? (A folder with this name will be created)hello-world

?

Which language do you want to use?

❯JavaScript

 Python

1Pick a name for your project

2Select a programming language for your project

3Select the type of project you want to init

We recommend selecting **"Hello World"** to quickly discover how iApp works. Use **advanced** only if you are familiar with iExec.

*   An iApp project is setup with the selected language
*   An ethereum wallet has been created (we use it to sign the iApp creation onchain)
*   A new folder has been created, it contains a very simple application, with the main code being located in `src/app.js` or `src/app.py`

🧪 Test your iApp [​](#🧪-test-your-iapp)
-----------------------------------------

To test your iApp, run the `iapp test` command. This will build a Docker image and run your application locally to simulate the TEE environment. You'll see the following steps:

Terminal

$ iapp test

✔

No app secret is configured (from iapp.config.json)

✔

App docker image built (sha256:9cc0de820aaaf8f86700a3ec4082fe69b9e9a48a117ebb0ade0d82d0879cbe41)

✔

App docker image ran and exited successfully.

The `iapp test` command uses your local Docker to build and execute the app, simulating how it will run in the iExec network's TEE environment.

Common Issues:

*   If you get `Error: Docker daemon is not accessible`: Make sure Docker is installed and running.
*   If you get `Error: Failed to locate iApp project root`: Ensure you are in your project folder before proceeding.

### Using arguments [​](#using-arguments)

You can pass arguments to your iApp using the `--args` option. This allows you to provide necessary inputs during runtime (you can use your name for example).

sh

    iapp test --args your-name

### 🔒 Using protected data [​](#🔒-using-protected-data)

You can pass a protectedData that you are authorized to process to your iApp using the `--protectedData` option.

Since nothing is actually deployed during testing, we use Protected Data mocks to test the app. Using `--protectedData` default will provide your app with the default protectedData mock.

sh

    iapp test --protectedData default

You can check how args and protectedData are processed in `src/app.js` or `src/app.py`

🚀 Deploy your iApp [​](#🚀-deploy-your-iapp)
---------------------------------------------

Deploy your iApp on the iExec protocol.

1Go to [Docker Hub Security Settings](https://hub.docker.com/settings/security)

2Click ["Personal access tokens"](https://app.docker.com/settings/personal-access-tokens) → "Generate new token"

3Name it "Test iExec iApp CLI". We highly recommend specifying an expiration date, typically a few days, weeks, or months in advance

4Select "Read & Write" permissions

5Save your token securely and your username

Once you have your token, you can deploy your iApp.

Terminal

$ iapp deploy --chain arbitrum-mainnet

✔

Using chain arbitrum-mainnet

?

This method requires sending blockchain transactions, transaction fees will be applied. Would you like to continue?Yes

✔

Using saved walletPrivateKey (from iapp.config.json)

📝 Make sure to save your **iApp address** after deployment - you'll need it later.

You can find your iApp address in the `iexec-app.json` file in your project folder.

⚠️ If you encounter issues during deployment, make sure the Docker BuildKit feature is enabled and supports AMD64 architecture:

sh

    docker buildx inspect --bootstrap | grep -i platforms

The output should include `linux/amd64` in the list of supported platforms. If not, update to the latest Docker Desktop version which includes these requirements.

If you set the wrong Docker username, you can change it by editing the `iapp.config.json` file

### 💰 Getting RLC Tokens [​](#💰-getting-rlc-tokens)

To deploy and run your iApp, you'll need RLC tokens to pay for:

*   **Workerpool execution costs** for running your iApp on decentralized compute resources
*   **Protected Data access fees** if your iApp requires confidential datasets (and you're not the data provider)
*   **iApp execution costs** if you're not the owner of the iApp you're running

**Getting RLC tokens:**

*   **For Testing**: Get free RLC tokens on Arbitrum Sepolia testnet using the [iExec RLC Faucet](https://explorer.iex.ec/arbitrum-sepolia-testnet/faucet)
*   **For Production**: Purchase RLC from [exchanges](/get-started/overview/rlc) or bridge from Ethereum using the [RLC Bridge](/get-started/tooling-and-explorers/bridge)

🏃 Run your iApp [​](#🏃-run-your-iapp)
---------------------------------------

Now you can run your application:

sh

    iapp run <my-iapp-address>

To sum up the process, we take the **iApp** and wrap it in the iExec framework, allowing it to run securely in a **Trusted Execution Environment (TEE)** for **confidential computing**. If you want to explore further, you can check the protocol documentation [here](https://protocol.docs.iex.ec/).

🎉 Congratulations! You've successfully deployed and run your first iApp on iExec. This is a significant milestone - your application is now ready to securely process confidential data in a trusted environment.

🎯 Key takeaways [​](#🎯-key-takeaways)
---------------------------------------

*   🔒 **iApp:** Special applications that run in TEEs to process protected data
*   🛠️ **iApp CLI:** Command-line tool for building, testing, and deploying iApp
*   🔐 **Protected Data:** Can be integrated and processed securely in your iApp
*   ⛓️ **Deployment:** Apps are deployed on iExec protocol to run in trusted environments

Next up: Alice will learn how to authorize the iApp and Bob to access and use her protected data.