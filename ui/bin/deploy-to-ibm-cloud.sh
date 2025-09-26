
#!/usr/bin/env bash

source ./.ibm-cloud-creds

# Check if the required environment variables exist

if [ -z "$IBMCLOUD_API_KEY" ]; then
  echo "Error: IBMCLOUD_API_KEY is not set."
  echo "Obtain IBMCLOUD_API_KEY via IBM Cloud console; click 'Manage'->'ACCESS IAM' select API Keys from left nav.."
  export ERRORS=true
fi
if [ -z "$KS_CLUSTER" ]; then
  echo "Error: KS_CLUSTER is not set; Obtain via IBM Cloud console."
  export ERRORS=true
fi
if [ -z "$KS_REGION" ]; then
  echo "Warning: KS_REGION is not set."
  echo "KS_REGION examples: us-south, eu-de, eu-gb, jp-tok"
  echo "Setting region to us-south"
fi
if [ "$ERRORS" ]; then
  echo "Update the .ibm-cloud-creds file with these variables and re-run script"
  exit 1
fi

# set default region
SS_REGION=${KS_REGION:-us-south}

set -x

# login to ibmcloud and set cluster as kubectl target
ibmcloud login -a https://cloud.ibm.com -r "${SS_REGION}" --apikey "${IBMCLOUD_API_KEY}"
ibmcloud oc init --host https://"${SS_REGION}".containers.cloud.ibm.com
ibmcloud oc cluster config --cluster "${KS_CLUSTER}"

# get the master url and login using openshift cli
MASTER_URL="$(ibmcloud oc cluster get -c "${KS_CLUSTER}" | grep "Master URL" | awk '{print $3}')"
oc login -u apikey -p "${IBMCLOUD_API_KEY}" --server="${MASTER_URL}"

ACTION=$1

case $ACTION in
  "apply")
    echo "APPLY"
    ;;
  "delete")
    echo "DELETE"
    set -x
    oc delete rolebinding mongodb-secret-reader -n mongodb
    oc delete role mongodb-secret-reader -n mongodb
    oc delete namespace solis-ui
    oc delete project solis-ui
    exit 1
    ;;
  *)
    echo "Invalid action. Valid actions are 'apply' or 'delete'."
    exit 1
    ;;
esac

if ! oc get projects | grep solis-ui >> /dev/null; then
    oc new-project solis-ui
fi

if ! oc get namespaces | grep solis-ui >> /dev/null; then
   oc create namespace solis-ui
fi

# Allow back-end to access mongo secrets
oc create serviceaccount mongodb-secret-reader -n solis-ui
oc create role mongodb-secret-reader --verb=get --resource=secrets --resource-name=mongodb-secrets -n mongodb
oc create rolebinding mongodb-secret-reader \
  --role=mongodb-secret-reader \
  --serviceaccount=solis-ui:mongodb-secret-reader \
  -n mongodb

# Make sure the cluster can access the registry
oc create secret docker-registry icr-pull-secret --docker-server=us.icr.io --docker-username=iamapikey --docker-password=${IBMCLOUD_API_KEY} -n solis-ui

# Link this secret to the service account
oc secrets link default icr-pull-secret --for=pull -n solis-ui

# Deploy yaml resources
set +x

oc config set-context --current --namespace=solis-ui

read -p "Do you want to proceed with the deploy (No for Dry Run)? [y|N]" response
if [[ $response =~ ^(yes|y|Y) ]]; then
  echo "Proceeding with the deployment..."
  for template in deployment/*.yaml; do
    cat $template | envsubst | oc ${ACTION} -n solis-ui -f -
  done
else
  echo "Running dry-run on client-side..." 
  for template in deployment/*.yaml; do
    cat $template | envsubst | oc ${ACTION} --dry-run=client -n solis-ui -f - 
  done
  exit 0
fi

# Update the deployments to use secret
oc set env deployment/solis-ui-backend PULL_SECRET=icr-pull-secret -n solis-ui
oc set env deployment/solis-ui-frontend PULL_SECRET=icr-pull-secret -n solis-ui

set -x

