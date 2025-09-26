#!/bin/bash

docker images | grep solis-ui | awk '{print $3}' | xargs docker rmi -f 
docker rm $(docker ps -a | grep "Exited" | awk '{print($1)}')
docker rm `docker ps -a  | grep Exit | awk '{ print $1 }'`
docker rmi -f $(docker images | grep "<none>" | awk '{print($3)}')
