#!/bin/bash

# IBM Registry - login & setup

source ./.ibm-cloud-creds

# ##### Deploy to RHM IBM Cloud Account #2029644

# Check if the required environment variables exist
if [ -z "$IBMCLOUD_API_KEY" ]; then
  echo "Error: IBMCLOUD_API_KEY is not set."
  echo "Obtain IBMCLOUD_API_KEY via IBM Cloud console; click 'Manage'->'ACCESS IAM' select API Keys from left nav.."
  exit 1
fi
if [ -z "$KS_REGION" ]; then
  echo "Warning: KS_REGION is not set."
  echo "KS_REGION examples: us-south, eu-de, eu-gb, jp-tok - setting to us-south"
fi

# set default region
SS_REGION=${KS_REGION:-us-south}

# Login to IBM Cloud
ibmcloud login -a https://cloud.ibm.com -r "${SS_REGION}" --apikey "${IBMCLOUD_API_KEY}"
ibmcloud plugin install -f container-registry
ibmcloud cr region-set ${SS_REGION}

if ! ibmcloud cr namespaces | grep "solis-ui" >> /dev/null; then
    ibmcloud cr namespace-add solis-ui
fi

ibmcloud cr login

# Tag images

# SS_VERSION=${KS_IMAGE_VERSION:-latest}

# docker tag solis-ui-backend:latest us.icr.io/solis-ui/solis-ui-backend:"${SS_VERSION}"
# docker tag solis-ui-frontend:latest us.icr.io/solis-ui/solis-ui-frontend:"${SS_VERSION}"

docker tag solis-ui-backend:latest us.icr.io/solis-ui/solis-ui-backend:latest
docker tag solis-ui-frontend:latest us.icr.io/solis-ui/solis-ui-frontend:latest

# Push

# docker push us.icr.io/solis-ui/solis-ui-backend:"${SS_VERSION}"
# docker push us.icr.io/solis-ui/solis-ui-frontend:"${SS_VERSION}"

docker push us.icr.io/solis-ui/solis-ui-backend:latest
docker push us.icr.io/solis-ui/solis-ui-frontend:latest
