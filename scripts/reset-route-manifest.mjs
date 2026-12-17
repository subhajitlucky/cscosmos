#!/usr/bin/env node
/* global process */
import { rmSync } from 'node:fs';
import path from 'node:path';

rmSync(path.join(process.cwd(), '.cscosmos-route-manifest'), {
  recursive: true,
  force: true,
});
