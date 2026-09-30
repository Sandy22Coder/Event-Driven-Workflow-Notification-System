import { Client } from "@elastic/elasticsearch";
import { config } from "../config/env.js";

export const elasticsearch = new Client({
  node: config.elasticsearch.node,
  requestTimeout: 2000,
  auth: config.elasticsearch.username && config.elasticsearch.password
    ? { username: config.elasticsearch.username, password: config.elasticsearch.password }
    : undefined
});
