#!/bin/bash

ACTION=$1
set -x
case $ACTION in
  "apply")
    echo "APPLY"
    if ! oc get namespaces | grep mongodb >> /dev/null; then
        oc create namespace mongodb
    fi
    if ! oc get serviceaccount | grep mongodb-sa >> /dev/null; then
        oc create serviceaccount mongodb-sa
    fi
    oc adm policy add-scc-to-user anyuid -z mongodb-sa -n mongodb
    oc adm policy add-scc-to-user privileged -z mongodb-sa -n mongodb
    ;;
  "delete")
    echo "DELETE"
    oc adm policy remove-scc-from-user anyuid -z mongodb-sa -n mongodb
    oc adm policy remove-scc-from-user privileged -z mongodb-sa -n mongodb
    oc delete serviceaccount mongodb-sa -n mongodb
    oc delete deployment mongodb -n mongodb
    oc delete service mongodb -n mongodb
    oc delete pvc mongodb-data-claim -n mongodb
    oc delete configmap mongodb-init-script -n mongodb
    oc delete secret generic mongodb-secrets -n mongodb
    oc delete namespace mongodb
    oc delete project mongodb
    exit 1
    ;;
  *)
    echo "Invalid action. Valid actions are 'apply' or 'delete'."
    exit 1
    ;;
esac

source ./.mongo

# Check if the required environment variables exist
if [ -z "$MONGO_INITDB_ROOT_USERNAME" ] || [ -z "$MONGO_INITDB_ROOT_PASSWORD" ]; then
      echo "Error: Not all env variables are set, check .mongo file for these: MONGO_INITDB_ROOT_USERNAME, MONGO_INITDB_ROOT_PASSWORD"
      exit 1
fi

oc config set-context --current --namespace=mongodb

echo "Create Secret"

if ! oc get secret | grep mongodb-secrets >> /dev/null; then
  oc create secret generic mongodb-secrets \
    --from-literal=root-username=${MONGO_INITDB_ROOT_USERNAME} \
    --from-literal=root-password=${MONGO_INITDB_ROOT_PASSWORD}
fi

echo "Create ConfigMap"

cat <<EOF | oc apply -f -
apiVersion: v1
kind: ConfigMap
metadata:
  name: mongodb-config
data:
  init.js: |
    db = db.getSiblingDB('quikboard');
    db.createUser({
        user: "${MONGO_INITDB_ROOT_USERNAME}",
        pwd: "${MONGO_INITDB_ROOT_PASSWORD}",
        roles: [{ role: "readWrite", db: "quikboard" }]
        });
    db = db.getSiblingDB('admin');  // Switch to the admin database
    db.createUser({
        user: "${MONGO_INITDB_ROOT_USERNAME}",
        pwd: "${MONGO_INITDB_ROOT_PASSWORD}",
        roles: [{ role: "userAdminAnyDatabase", db: "admin" }, { role: "readWriteAnyDatabase", db: "admin" }]
        });
EOF

echo "Create Persistent Volume Claim"

cat <<EOF | oc apply -f -
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: mongodb-data-claim
spec:
  accessModes:
    - ReadWriteOnce
  resources:
    requests:
      storage: 1Gi
  storageClassName: ibmc-block-gold
EOF

# echo "Create Network Policy"
# cat <<EOF | oc apply -f -
# apiVersion: networking.k8s.io/v1
# kind: NetworkPolicy
# metadata:
#  name: mongodb-network-policy
# spec:
#   podSelector:
#    matchLabels:
#      service: mongodb
#  ingress:
#    - from:
#        - podSelector:
#            matchLabels:
#              access-mongodb: "true"
#      ports:
#        - protocol: TCP
#          port: 27017
#EOF

oc apply -f ./mongo/mongodb-deployment.yaml

echo "Verify..."

oc get all
oc describe deployment mongodb
oc logs deployment/mongodb
