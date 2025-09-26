# ITOps Observability Studio

This repository has code for ITOps Observability Studio, an implementation of our 3 tier multi-agent framework.

To bring it up, do the following.  

pip install -r requirements.txt  

sudo /data/miniforge3/bin/conda create -n <env\_name> python=3.10.16

cd orchestrator
podman build -t solis/orchestrator .
podman run -d -p 9000:9000 \
  -e SCHEMA\_MAPPING\_AGENT\_URL=http://localhost:8001 \
  -e GRAPHQL\_QUERY\_AGENT\_URL=http://localhost:8002 \
  -e TRACE\_PRUNING\_AGENT\_URL=http://localhost:8003 \
  -e DATA\_DASHBOARD\_AGENT\_URL=http://localhost:8004 \
  -e ORCH\_PORT=9000 \
  solis/orchestrator
