/* FD ON FIRE — Equipment, Compliance & Grant Readiness Center */
window.fdEquipmentCompliance = {assets:[],inspections:[],documents:[],grants:[],maintenance:[]};
let fdEqActiveTab="overview";
function fdEqDate(v){return v?new Date(v+(String(v).length===10?"T12:00:00":"")).toLocaleDateString():"Not set";}
function fdEqMoney(v){return Number(v||0).toLocaleString(undefined,{style:"currency",currency:"USD",maximumFractionDigits:0});}
function fdEqVal(id){return document.getElementById(id)?.value?.trim()||"";}
function fdEqField(id,label,type="text",placeholder=""){return '<div class="field"><label>'+label+'</label><input id="'+id+'" type="'+type+'" placeholder="'+placeholder+'"></div>';}
function fdEqArea(id,label,placeholder=""){return '<div class="field"><label>'+label+'</label><textarea id="'+id+'" placeholder="'+placeholder+'"></textarea></div>';}
function fdEqSelect(id,label,options){return '<div class="field"><label>'+label+'</label><select id="'+id+'">'+options+'</select></div>';}
function fdEqTab(tab){fdEqActiveTab=tab;fdEqRender();}
async function loadEquipmentComplianceCenter(){
 const d=deptId();if(!d)throw new Error("Choose a department first.");
 const r=await Promise.all([
  db.from("fd_equipment_assets").select("*").eq("department_id",d).order("name"),
  db.from("fd_equipment_inspections").select("*").eq("department_id",d).order("performed_at",{ascending:false}).limit(150),
  isChief()?db.from("fd_department_documents").select("*").eq("department_id",d).order("expires_on"):Promise.resolve({data:[],error:null}),
  isChief()?db.from("fd_grant_projects").select("*").eq("department_id",d).order("created_at",{ascending:false}):Promise.resolve({data:[],error:null}),
  db.from("fd_maintenance_requests").select("id,title,priority,status,due_at").eq("department_id",d).order("created_at",{ascending:false}).limit(100)
 ]);
 for(let i=0;i<4;i++)if(r[i].error)throw r[i].error;
 window.fdEquipmentCompliance={assets:r[0].data||[],inspections:r[1].data||[],documents:r[2].data||[],grants:r[3].data||[],maintenance:r[4].error?[]:(r[4].data||[])};
 fdEqActiveTab="overview";fdEqRender();
}
function fdEqRender(){
 const d=window.fdEquipmentCompliance,a=d.assets||[],ins=d.inspections||[],docs=d.documents||[],gr=d.grants||[];
 const today=new Date();today.setHours(0,0,0,0);
 const past=v=>v&&new Date(v+"T00:00:00")<today;
 const soon=v=>v&&(new Date(v+"T00:00:00")-today)/86400000<=30;
 const overdue=a.filter(x=>past(x.next_inspection_due)||past(x.expiration_date));
 const low=a.filter(x=>Number(x.minimum_quantity||0)>0&&Number(x.quantity||0)<=Number(x.minimum_quantity||0));
 const bad=a.filter(x=>["poor","out_of_service"].includes(x.condition_status));
 const expired=docs.filter(x=>past(x.expires_on));
 const tabs=[["overview","Overview"],["assets","Inventory"],["checks","Inspections & SCBA"],["documents","Documents"],["grants","Grant Readiness"]];
 let h='<div class="panel"><div class="eyebrow">Department readiness</div><h2>Equipment & Compliance Center</h2><p class="small">Inventory, inspection dates, SCBA checks, batteries, documents, maintenance and grant planning.</p><div class="quickstats"><div class="stat"><b>'+a.length+'</b><span>ASSETS</span></div><div class="stat"><b>'+(overdue.length+expired.length)+'</b><span>OVERDUE</span></div><div class="stat"><b>'+gr.length+'</b><span>GRANT PROJECTS</span></div></div></div><div class="grid" style="grid-template-columns:repeat(2,minmax(0,1fr));margin:12px 0">';
 tabs.forEach(t=>h+='<button class="btn '+(fdEqActiveTab===t[0]?'':'secondary')+'" style="margin:0" onclick="fdEqTab(&#39;'+t[0]+'&#39;)">'+t[1]+'</button>');
 h+='</div>';
 if(fdEqActiveTab==="overview"){
  h+='<div class="panel"><h2>Readiness Snapshot</h2><div class="quickstats"><div class="stat"><b>'+overdue.length+'</b><span>OVERDUE TESTS</span></div><div class="stat"><b>'+low.length+'</b><span>LOW INVENTORY</span></div><div class="stat"><b>'+bad.length+'</b><span>REPAIR / OOS</span></div></div><p class="small">Expired documents: '+expired.length+' · Assets due within 30 days: '+a.filter(x=>soon(x.next_inspection_due)||soon(x.expiration_date)).length+'</p></div>';
  h+=fdEqAssetList(a.filter(x=>past(x.next_inspection_due)||past(x.expiration_date)||["poor","out_of_service"].includes(x.condition_status)||(Number(x.minimum_quantity||0)>0&&Number(x.quantity||0)<=Number(x.minimum_quantity||0))));
  h+='<div class="panel"><h2>Upcoming Documents</h2>'+(docs.length?docs.slice(0,8).map(x=>'<div class="record"><h3>'+escapeHTML(x.document_name)+'</h3><p>'+escapeHTML(x.document_type)+' · Expires '+fdEqDate(x.expires_on)+'</p></div>').join(""):noRecords("No documents entered."))+'</div>';
 }
 if(fdEqActiveTab==="assets"){
  h+='<div class="panel"><h2>Add Department Asset / Supply</h2><p class="small">Track PPE, tools, SCBA, cylinders, hoses, ladders, extinguishers, radios, batteries, medical supplies, consumables, station equipment and more.</p>';
  h+=fdEqField("eqName","ITEM / EQUIPMENT NAME","text","Example: SCBA Pack 01");
  h+=fdEqSelect("eqCategory","CATEGORY",["SCBA","SCBA Cylinder","Fire Hose","Hose Appliance / Nozzle","Ground Ladder","Fire Extinguisher","Turnout Gear / PPE","Radio / Communications","Battery","Medical / EMS","AED","Gas Detector","Thermal Camera","Rescue Tool","Hydraulic Rescue Tool","Power Tool","Chain Saw","Generator","Water Pump","Portable Lighting","Rope / Rigging","Hydrant Equipment","Apparatus Equipment","Vehicle","Fuel / Foam / Consumable","Station Equipment","Other"].map(x=>'<option>'+x+'</option>').join(""));
  h+=fdEqField("eqTag","ASSET TAG / UNIT NUMBER")+fdEqField("eqSerial","SERIAL NUMBER")+fdEqField("eqManufacturer","MANUFACTURER")+fdEqField("eqModel","MODEL")+fdEqField("eqAssigned","ASSIGNED TO / APPARATUS")+fdEqField("eqLocation","STORAGE LOCATION");
  h+=fdEqSelect("eqCondition","CONDITION",'<option value="new">New</option><option value="good" selected>Good</option><option value="fair">Fair</option><option value="poor">Poor / needs repair</option><option value="out_of_service">Out of service</option><option value="retired">Retired</option>');
  h+=fdEqField("eqQty","CURRENT QUANTITY","number","1")+fdEqField("eqMin","MINIMUM / REORDER LEVEL","number","0")+fdEqField("eqCost","UNIT COST ($)","number","0")+fdEqField("eqReplace","REPLACEMENT COST ($)","number","0");
  h+=fdEqField("eqAcquired","DATE ACQUIRED","date")+fdEqField("eqManufactured","MANUFACTURE DATE","date")+fdEqField("eqDue","NEXT INSPECTION / TEST DUE","date")+fdEqField("eqExpiry","EXPIRATION / RETIREMENT DATE","date")+fdEqArea("eqNotes","NOTES","Age, condition, repairs, replacement need...");
  h+=(isChief()?'<button class="btn" onclick="fdEqSaveAsset()">Save Asset</button>':'<p class="notice">Official inventory edits are restricted to chief-level officers. Members can submit inspection findings.')+'<p id="eqAssetMessage" class="message"></p></div>'+fdEqAssetList(a);
 }
 if(fdEqActiveTab==="checks"){
  const opts='<option value="">Choose equipment</option>'+a.filter(x=>x.record_status!=="retired").map(x=>'<option value="'+x.id+'">'+escapeHTML(x.name+(x.asset_tag?" · "+x.asset_tag:""))+'</option>').join("");
  h+='<div class="panel"><h2>Record Equipment Inspection / Check</h2><p class="small">Use for daily or shift checks, SCBA pack checks, cylinder hydrostatic tests, hose and ladder tests, extinguisher inspections, battery checks and other equipment tests.</p>';
  h+=fdEqSelect("eqCheckAsset","EQUIPMENT",opts)+fdEqSelect("eqCheckType","CHECK / TEST TYPE",["Daily / shift check","SCBA pack inspection","SCBA functional / flow test","SCBA cylinder hydrostatic test","SCBA battery check","Fire hose test","Ground ladder test","Fire extinguisher inspection","Radio / battery check","Thermal camera check","Gas detector calibration","AED battery / pad check","Rescue tool inspection","Other"].map(x=>'<option>'+x+'</option>').join(""));
  h+=fdEqSelect("eqCheckResult","RESULT",'<option value="passed">PASS — operational</option><option value="needs_attention">NEEDS ATTENTION</option><option value="out_of_service">OUT OF SERVICE</option>');
  h+=fdEqField("eqCheckPerformed","DATE CHECKED","date")+fdEqField("eqCheckDue","NEXT DUE DATE","date")+fdEqSelect("eqBatteryStatus","BATTERY CONDITION",'<option value="">Not applicable / not checked</option><option value="good">Good / charged</option><option value="charging">Charging</option><option value="replace_soon">Replace soon</option><option value="replace_now">Replace now</option>');
  h+=fdEqField("eqBatteryReplaced","BATTERY LAST REPLACED","date")+fdEqField("eqBatteryDue","BATTERY REPLACEMENT DUE","date")+fdEqField("eqCylinderDue","SCBA CYLINDER HYDROSTATIC TEST DUE","date")+fdEqField("eqTester","TESTER / INSPECTOR NAME")+fdEqArea("eqCheckChecklist","CHECKLIST / COMPONENT RESULTS","List each item checked and its result...")+fdEqArea("eqCheckNotes","FINDINGS / DEFICIENCIES","Defects, corrective action, test vendor...");
  h+='<button class="btn" onclick="fdEqSaveInspection()">Save Inspection Record</button><p id="eqCheckMessage" class="message"></p></div><div class="panel"><h2>Inspection History</h2>';
  h+=(ins.length?ins.map(x=>'<div class="record"><div class="rowline"><h3>'+escapeHTML(x.inspection_type)+'</h3><span class="pill '+(x.result==="passed"?"good":"bad")+'">'+escapeHTML(x.result.replaceAll("_"," "))+'</span></div><p>'+escapeHTML(a.find(y=>y.id===x.asset_id)?.name||"Equipment")+' · '+fdEqDate(x.performed_at?.slice(0,10))+'</p><p>Next due: '+fdEqDate(x.due_at)+' · Battery: '+escapeHTML(x.battery_status||"Not recorded")+' · Cylinder hydro due: '+fdEqDate(x.cylinder_hydro_due)+'</p>'+(x.checklist_notes?'<p><b>Checklist:</b> '+escapeHTML(x.checklist_notes)+'</p>':'')+(x.notes?'<p><b>Findings:</b> '+escapeHTML(x.notes)+'</p>':'')+'</div>').join(""):noRecords("No equipment checks recorded."))+'</div>';
 }
 if(fdEqActiveTab==="documents"){
  h+='<div class="panel"><h2>Department Licenses, Insurance & Documents</h2><p class="small">Track liability insurance, workers compensation, vehicle insurance, registrations, inspections, permits, radio licenses, mutual-aid agreements and policy reviews.</p>';
  h+=fdEqField("eqDocName","DOCUMENT / POLICY NAME")+fdEqSelect("eqDocType","DOCUMENT TYPE",["Department liability insurance","Workers' compensation","Vehicle insurance","Building insurance","Vehicle registration","Vehicle inspection","Department license / permit","Radio license","Tax-exempt / nonprofit documentation","Mutual aid agreement","SOG / policy review","Grant eligibility document","Other"].map(x=>'<option>'+x+'</option>').join(""));
  h+=fdEqField("eqDocAgency","ISSUING AGENCY / INSURER")+fdEqField("eqDocNumber","POLICY / REFERENCE NUMBER")+fdEqField("eqDocIssued","ISSUED DATE","date")+fdEqField("eqDocExpires","EXPIRATION DATE","date")+fdEqField("eqDocRenewal","RENEWAL START / DUE DATE","date")+fdEqField("eqDocUrl","DOCUMENT LINK (OPTIONAL)","url","https://")+fdEqArea("eqDocNotes","NOTES","Coverage, renewal contact, requirements...");
  h+=(isChief()?'<button class="btn" onclick="fdEqSaveDocument()">Save Department Document</button>':'<p class="notice">Department document records are restricted to chief-level officers.')+'<p id="eqDocMessage" class="message"></p></div><div class="panel"><h2>Document Register</h2>';
  h+=(docs.length?docs.map(x=>'<div class="record"><h3>'+escapeHTML(x.document_name)+'</h3><p>'+escapeHTML(x.document_type)+' · '+escapeHTML(x.issuing_agency||"No issuer entered")+'</p><p>Expires: '+fdEqDate(x.expires_on)+' · Renewal: '+fdEqDate(x.renewal_due_on)+'</p>'+(x.document_url?'<p><a href="'+escapeHTML(x.document_url)+'" target="_blank" rel="noopener">Open document link ↗</a></p>':'')+'</div>').join(""):noRecords("No department documents entered."))+'</div>';
 }
 if(fdEqActiveTab==="grants"){
  const needs=a.filter(x=>["poor","out_of_service"].includes(x.condition_status)||past(x.expiration_date)||past(x.next_inspection_due));
  const shortage=a.filter(x=>Number(x.minimum_quantity||0)>0&&Number(x.quantity||0)<=Number(x.minimum_quantity||0));
  const estimate=needs.reduce((s,x)=>s+Number(x.replacement_cost||x.unit_cost||0)*Math.max(1,Number(x.quantity||1)),0);
  h+='<div class="panel"><h2>Grant Readiness Snapshot</h2><p>Build a documented equipment needs assessment from department records. Verify all requirements, dates, prices, eligibility and vendor quotes before applying.</p><div class="quickstats"><div class="stat"><b>'+needs.length+'</b><span>REPLACEMENT NEEDS</span></div><div class="stat"><b>'+shortage.length+'</b><span>SUPPLY SHORTAGES</span></div><div class="stat"><b>'+fdEqMoney(estimate)+'</b><span>ESTIMATED REPLACEMENT COST</span></div></div><button class="btn secondary" onclick="fdEqCopyNeedsReport()">Generate / Copy Needs Assessment</button><p id="eqGrantReportMessage" class="message"></p></div>';
  h+='<div class="panel"><h2>Create Grant Project</h2>'+fdEqField("eqGrantTitle","PROJECT TITLE","text","Example: Replace aging SCBA packs")+fdEqField("eqGrantProgram","FUNDING PROGRAM / GRANT")+fdEqSelect("eqGrantStatus","PROJECT STATUS",'<option value="idea">Idea / potential need</option><option value="researching">Researching eligibility</option><option value="drafting">Drafting application</option><option value="submitted">Submitted</option><option value="awarded">Awarded</option><option value="denied">Not awarded</option><option value="completed">Completed</option>');
  h+=fdEqArea("eqGrantDescription","PROJECT DESCRIPTION","What will the department purchase or accomplish?")+fdEqArea("eqGrantNeed","STATEMENT OF NEED","What problem does the department face? Include age, condition and service issues.")+fdEqArea("eqGrantImpact","COMMUNITY IMPACT","Explain public safety and service impact...")+fdEqField("eqGrantCalls","ANNUAL CALL VOLUME","number","0")+fdEqField("eqGrantPopulation","POPULATION SERVED","number","0")+fdEqField("eqGrantArea","COVERAGE AREA (SQUARE MILES)","number","0")+fdEqField("eqGrantMutualAid","MUTUAL AID RESPONSES PER YEAR","number","0")+fdEqField("eqGrantVolunteers","ACTIVE VOLUNTEER FIREFIGHTERS","number","0")+fdEqArea("eqGrantBudget","ITEMIZED BUDGET — ONE ITEM PER LINE","Example: SCBA packs | 4 | 8500");
  h+=fdEqField("eqGrantAmount","AMOUNT REQUESTED ($)","number","0")+fdEqField("eqGrantMatch","DEPARTMENT MATCH ($)","number","0")+fdEqField("eqGrantDeadline","APPLICATION DEADLINE","date")+fdEqArea("eqGrantNotes","BUDGET / SUPPORTING NOTES","Quotes needed, match source, approvals, vendor...");
  h+=(isChief()?'<button class="btn" onclick="fdEqSaveGrant()">Save Grant Project</button>':'<p class="notice">Grant projects are managed by chief-level officers.')+'<p id="eqGrantMessage" class="message"></p></div><div class="panel"><h2>Saved Grant Projects</h2>';
  h+=(gr.length?gr.map(x=>'<div class="record"><h3>'+escapeHTML(x.project_title)+'</h3><p>'+escapeHTML(x.funding_program||"Funding program not selected")+' · '+escapeHTML(x.status)+'</p><p>Requested: '+fdEqMoney(x.requested_amount)+' · Match: '+fdEqMoney(x.department_match)+' · Deadline: '+fdEqDate(x.application_deadline)+'</p><p>'+escapeHTML(x.statement_of_need||"")+'</p></div>').join(""):noRecords("No grant projects started."))+'</div>';
 }
 setModuleContent(h);
}
function fdEqAssetList(list){
 if(!list.length)return '<div class="panel"><h2>Equipment Inventory</h2>'+noRecords("No equipment entered yet. Add the department&#39;s first asset.")+'</div>';
 return '<div class="panel"><h2>Equipment Inventory ('+list.length+')</h2>'+list.map(x=>'<div class="record"><div class="rowline"><h3>'+escapeHTML(x.name)+'</h3><span class="pill '+(["poor","out_of_service"].includes(x.condition_status)?"bad":"good")+'">'+escapeHTML(x.condition_status.replaceAll("_"," "))+'</span></div><p>'+escapeHTML(x.category)+' · Tag: '+escapeHTML(x.asset_tag||"Not assigned")+' · Serial: '+escapeHTML(x.serial_number||"Not recorded")+'</p><p>Qty: '+Number(x.quantity||0)+' · Minimum: '+Number(x.minimum_quantity||0)+' · Location: '+escapeHTML(x.location||"Not recorded")+'</p><p>Inspection due: '+fdEqDate(x.next_inspection_due)+' · Expiration: '+fdEqDate(x.expiration_date)+'</p><p>Replacement estimate: '+fdEqMoney(x.replacement_cost||x.unit_cost)+'</p>'+(x.notes?'<p>'+escapeHTML(x.notes)+'</p>':'')+'</div>').join("")+'</div>';
}
async function fdEqSaveAsset(){
 try{if(!isChief())throw new Error("Chief-level access is required.");const name=fdEqVal("eqName");if(!name)throw new Error("Enter an equipment name.");
 const row={department_id:deptId(),name,category:fdEqVal("eqCategory"),asset_tag:fdEqVal("eqTag")||null,serial_number:fdEqVal("eqSerial")||null,manufacturer:fdEqVal("eqManufacturer")||null,model:fdEqVal("eqModel")||null,assigned_to:fdEqVal("eqAssigned")||null,location:fdEqVal("eqLocation")||null,condition_status:fdEqVal("eqCondition"),quantity:Number(fdEqVal("eqQty")||1),minimum_quantity:Number(fdEqVal("eqMin")||0),unit_cost:Number(fdEqVal("eqCost")||0),replacement_cost:Number(fdEqVal("eqReplace")||0),acquired_on:fdEqVal("eqAcquired")||null,manufacture_date:fdEqVal("eqManufactured")||null,next_inspection_due:fdEqVal("eqDue")||null,expiration_date:fdEqVal("eqExpiry")||null,notes:fdEqVal("eqNotes")||null,created_by:currentUser.id};
 const {error}=await db.from("fd_equipment_assets").insert(row);if(error)throw error;await loadEquipmentComplianceCenter();fdEqActiveTab="assets";fdEqRender();msg("moduleMessage","Equipment asset saved.","success");
 }catch(e){const n=document.getElementById("eqAssetMessage");if(n)n.textContent=e.message;else showError(e);}
}
async function fdEqSaveInspection(){
 try{const id=fdEqVal("eqCheckAsset");if(!id)throw new Error("Choose the equipment being checked.");
 const row={department_id:deptId(),asset_id:id,inspection_type:fdEqVal("eqCheckType"),result:fdEqVal("eqCheckResult"),performed_at:fdEqVal("eqCheckPerformed")?new Date(fdEqVal("eqCheckPerformed")+"T12:00:00").toISOString():new Date().toISOString(),due_at:fdEqVal("eqCheckDue")||null,checked_by:currentUser.id,tester_name:fdEqVal("eqTester")||null,battery_status:fdEqVal("eqBatteryStatus")||null,battery_replaced_on:fdEqVal("eqBatteryReplaced")||null,battery_due_on:fdEqVal("eqBatteryDue")||null,cylinder_hydro_due:fdEqVal("eqCylinderDue")||null,notes:fdEqVal("eqCheckNotes")||null,checklist_notes:fdEqVal("eqCheckChecklist")||null,checklist:{items:fdEqVal("eqCheckChecklist").split("\n").filter(Boolean)}};
 const {error}=await db.from("fd_equipment_inspections").insert(row);if(error)throw error;
 if(row.result!=="passed"){const m=await db.from("fd_maintenance_requests").insert({department_id:deptId(),reported_by:currentUser.id,title:"Equipment check: "+row.inspection_type,description:row.notes||"Equipment check marked "+row.result.replaceAll("_"," ")+". Follow-up required.",priority:row.result==="out_of_service"?"urgent":"high",status:"open"});if(m.error)console.warn("Maintenance follow-up could not be created:",m.error.message);}
 await loadEquipmentComplianceCenter();fdEqActiveTab="checks";fdEqRender();msg("moduleMessage","Inspection record saved.","success");
 }catch(e){const n=document.getElementById("eqCheckMessage");if(n)n.textContent=e.message;else showError(e);}
}
async function fdEqSaveDocument(){
 try{if(!isChief())throw new Error("Chief-level access is required.");const name=fdEqVal("eqDocName");if(!name)throw new Error("Enter a document name.");const exp=fdEqVal("eqDocExpires");
 const row={department_id:deptId(),document_name:name,document_type:fdEqVal("eqDocType"),issuing_agency:fdEqVal("eqDocAgency")||null,reference_number:fdEqVal("eqDocNumber")||null,issued_on:fdEqVal("eqDocIssued")||null,expires_on:exp||null,renewal_due_on:fdEqVal("eqDocRenewal")||null,document_url:fdEqVal("eqDocUrl")||null,notes:fdEqVal("eqDocNotes")||null,status:exp&&new Date(exp+"T00:00:00")<new Date(new Date().toDateString())?"expired":"active",created_by:currentUser.id};
 const {error}=await db.from("fd_department_documents").insert(row);if(error)throw error;await loadEquipmentComplianceCenter();fdEqActiveTab="documents";fdEqRender();msg("moduleMessage","Department document saved.","success");
 }catch(e){const n=document.getElementById("eqDocMessage");if(n)n.textContent=e.message;else showError(e);}
}
async function fdEqSaveGrant(){
 try{if(!isChief())throw new Error("Chief-level access is required.");const title=fdEqVal("eqGrantTitle");if(!title)throw new Error("Enter a project title.");
 const row={department_id:deptId(),project_title:title,funding_program:fdEqVal("eqGrantProgram")||null,status:fdEqVal("eqGrantStatus"),project_description:fdEqVal("eqGrantDescription")||null,statement_of_need:fdEqVal("eqGrantNeed")||null,community_impact:fdEqVal("eqGrantImpact")||null,requested_amount:Number(fdEqVal("eqGrantAmount")||0),department_match:Number(fdEqVal("eqGrantMatch")||0),application_deadline:fdEqVal("eqGrantDeadline")||null,annual_call_volume:Number(fdEqVal("eqGrantCalls")||0),population_served:Number(fdEqVal("eqGrantPopulation")||0),coverage_area_sq_mi:Number(fdEqVal("eqGrantArea")||0),mutual_aid_responses:Number(fdEqVal("eqGrantMutualAid")||0),volunteer_staffing_count:Number(fdEqVal("eqGrantVolunteers")||0),budget_items:fdEqVal("eqGrantBudget").split("\n").map(line=>line.split("|").map(v=>v.trim())).filter(v=>v[0]).map(v=>({item:v[0],quantity:Number(v[1]||1),unit_cost:Number(v[2]||0)})),supporting_notes:fdEqVal("eqGrantNotes")||null,created_by:currentUser.id};
 const {error}=await db.from("fd_grant_projects").insert(row);if(error)throw error;await loadEquipmentComplianceCenter();fdEqActiveTab="grants";fdEqRender();msg("moduleMessage","Grant project saved.","success");
 }catch(e){const n=document.getElementById("eqGrantMessage");if(n)n.textContent=e.message;else showError(e);}
}
async function fdEqCopyNeedsReport(){
 const d=window.fdEquipmentCompliance,a=d.assets||[],docs=d.documents||[],m=d.maintenance||[],today=new Date();
 const need=a.filter(x=>["poor","out_of_service"].includes(x.condition_status)||x.expiration_date&&new Date(x.expiration_date+"T00:00:00")<today||x.next_inspection_due&&new Date(x.next_inspection_due+"T00:00:00")<today);
 const lines=["FD ON FIRE — DEPARTMENT EQUIPMENT NEEDS ASSESSMENT","Department: "+(currentDepartment?.departments?.name||"Department"),"Prepared: "+new Date().toLocaleDateString(),"","EQUIPMENT REPLACEMENT / CONDITION NEEDS"];
 need.forEach(x=>lines.push("- "+x.name+" ("+x.category+"): "+x.condition_status+"; replacement estimate "+fdEqMoney(x.replacement_cost||x.unit_cost)+"; "+(x.notes||"No notes")));
 lines.push("","LOW INVENTORY / SUPPLY NEEDS");a.filter(x=>Number(x.minimum_quantity||0)>0&&Number(x.quantity||0)<=Number(x.minimum_quantity||0)).forEach(x=>lines.push("- "+x.name+": quantity "+x.quantity+"; minimum "+x.minimum_quantity+"; unit cost "+fdEqMoney(x.unit_cost)));
 lines.push("","DEPARTMENT DOCUMENTS");docs.forEach(x=>lines.push("- "+x.document_name+" ("+x.document_type+"): expires "+(x.expires_on||"not entered")));
 lines.push("","OPEN MAINTENANCE ITEMS");m.filter(x=>!["resolved","closed"].includes(x.status)).forEach(x=>lines.push("- "+x.title+" ("+x.priority+"): "+x.status));
 lines.push("","Verify all dates, standards, quotes, eligibility and application requirements. This planning report is not a grant award or compliance certification.");
 try{await navigator.clipboard.writeText(lines.join("\n"));msg("eqGrantReportMessage","Needs assessment copied. Paste it into your grant worksheet.","success");}catch(e){msg("eqGrantReportMessage","Clipboard unavailable. Please try again from your browser.");}
}
