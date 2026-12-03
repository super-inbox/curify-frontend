// Compatibility command: never randomly replace reviewed preview references.
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const result=spawnSync(process.execPath,[path.join(__dirname,'validate_template_preview_assets.cjs'),'--write'],{stdio:'inherit'});
process.exit(result.status ?? 1);
