'use strict';
// Snapshot the published app metadata for local files and offline packages.
const fs=require('node:fs'),path=require('node:path');
const projects=path.resolve(__dirname,'../../../web-projects');
const site=fs.readFileSync(path.join(projects,'SuiteKit/gamepack.py'),'utf8');
const [,version,date]=/"Starbloom"\s*:\s*\("starbloom",\s*"([^"]+)",\s*"([^"]+)"/.exec(site)||[];
const release=JSON.parse(fs.readFileSync(path.join(projects,'portal/updates/Starbloom.json'),'utf8'));
const published=release.app==='Starbloom'&&release.web?.version===version&&release.published===date?date:null;
const metadata={version:version||null,published};
fs.writeFileSync(path.resolve(__dirname,'../release.js'),
  '// Generated from SuiteKit and the Starbloom release manifest by tools/release.cjs.\n'+
  'SB.release=Object.freeze('+JSON.stringify(metadata)+');\n');
console.log(metadata);
