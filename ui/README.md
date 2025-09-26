# Solis DAL AI
Autonomous Multi-modal Agents for ITOps Observability


```
curl -fsSL https://rpm.nodesource.com/setup_22.x | sudo bash -
sudo dnf install nodejs -y
node -v
npm -v
sudo npm install pm2 -g
sudo npm install --global yarn

yarn install
yarn run build

pm2 start yarn -- run dev
pm2 stop all
```

## Original instructions

## Build
```
yarn run build
```

## Development Run - note a backend and front-end server will both launch with this command
```
yarn run dev
```
## Prod run
```
yarn run start
```
