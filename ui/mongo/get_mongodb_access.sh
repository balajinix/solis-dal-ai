#!/bin/bash

NAMESPACE="mongodb"
APP_LABEL="service=mongodb"
oc project $NAMESPACE

ROUTE_HOSTNAME=$(oc get route mongodb -o jsonpath='{.spec.host}')
SERVICE_PORT=$(oc get svc -l $APP_LABEL -o jsonpath='{.items[0].spec.ports[0].port}')
NODE_PORT=$(oc get svc -l $APP_LABEL -o jsonpath='{.items[0].spec.ports[0].nodePort}')

# Print the results
echo "MongoDB External Access Information:"
echo "-------------------------------------"

if [ -n "$ROUTE_HOSTNAME" ]; then
    echo "Route Hostname: $ROUTE_HOSTNAME"
    echo "Port: $SERVICE_PORT"
    echo
    echo "Connection string format:"
    echo "mongodb://<username>:<password>@$ROUTE_HOSTNAME:$SERVICE_PORT/<database>"
elif [ -n "$NODE_PORT" ]; then
    echo "No Route found. Using NodePort."
    echo "NodePort: $NODE_PORT"
    echo
    echo "To access, you'll need to use the IP of any node in your cluster."
    echo "Connection string format:"
    echo "mongodb://<username>:<password>@<node-ip>:$NODE_PORT/<database>"
else
    echo "No Route or NodePort found. The service might be of type ClusterIP, which is not externally accessible."
    echo "You may need to set up a Route or change the service type to NodePort or LoadBalancer for external access."
fi

echo
echo "Note: Replace <username>, <password>, and <database> with your actual credentials and database name."
