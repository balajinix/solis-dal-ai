const devFrontEndConfig = {
    backEndUrl: 'http://localhost:9002',
    backEndHost: 'localhost',
    backEndPort: 9002
};

const stageFrontEndConfig = {
    backEndUrl: 'http://node-default.mcsp-sample-app-e45420c0be249b88cfacab5f393b43c1-0000.us-south.containers.appdomain.cloud',
    backEndHost: 'node-default.mcsp-sample-app-e45420c0be249b88cfacab5f393b43c1-0000.us-south.containers.appdomain.cloud',
    backEndPort: 9002
};

const prodFrontEndConfig = {
    backEndUrl: 'http://solis-ui-backend-solis-ui.jw-oneplatfom-e45420c0be249b88cfacab5f393b43c1-0000.us-south.containers.appdomain.cloud',
    backEndHost: 'solis-ui-backend-solis-ui.jw-oneplatfom-e45420c0be249b88cfacab5f393b43c1-0000.us-south.containers.appdomain.cloud',
    backEndPort: 9002
};

export default function getFrontEndConfig(env) {
  switch (env) {
    case 'dev':
      return devFrontEndConfig;
    case 'stg':
      return stageFrontEndConfig;
    case 'prod':
      return prodFrontEndConfig;
    default:
      throw new Error(`Unknown environment ${env}`);
  }
};
