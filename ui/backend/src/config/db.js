const mongoose = require('mongoose');

const csbYamlSchema = new mongoose.Schema({
  productName: String,
  productDesc: String,
  owner: String,
  serviceId: String,
});

const prYamlSchema = new mongoose.Schema({
  serviceId: String,
  // Add other PR YAML fields here
});

const CSBYaml = mongoose.model('CSBYaml', csbYamlSchema);
const PRYaml = mongoose.model('PRYaml', prYamlSchema);

module.exports = { CSBYaml, PRYaml };