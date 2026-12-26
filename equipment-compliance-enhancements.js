/* FD ON FIRE — Equipment & Compliance finishing layer */
(function(){
  const BUCKET = "fd-dept-compliance";
  let editingAssetId = null;
  let editingGrantId = null;
  let editingDocumentId = null;

  function byId(id){ return document.getElementById(id); }
  function panelByHeading(text){
    return Array.from(document.querySelectorAll(".panel")).find(p => (p.querySelector("h2")?.textContent || "").trim().startsWith(text));
  }
  function fieldValue(id){ return byId(id)?.value?.trim() || ""; }
  function addFileInput(panel,id,label){
    if(!panel || byId(id)) return;
    const wrap=document.createElement("div");wrap.className="field";
    const l=document.createElement("label");l.textContent=label;
    const input=document.createElement("input");input.id=id;input.type="file";
    input.accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.xls,.xlsx,.txt";
    wrap.append(l,input);panel.appendChild(wrap);
  }
  function addButton(parent,label,fn,secondary=true){
    const b=document.createElement("button");b.type="button";b.className="btn"+(secondary?" secondary":"");b.textContent=label;b.style.margin="4px";
    b.addEventListener("click",fn);parent.appendChild(b);return b;
  }
  function dateStatus(v){
    if(!v)return null;
    const d=new Date(v+"T00:00:00");const now=new Date();now.setHours(0,0,0,0);
    const days=Math.ceil((d-now)/86400000);
    if(days<0)return {label:"OVERDUE",days};
    if(days<=30)return {label:"DUE IN "+days+" DAYS",days};
    return null;
  }
  function addAlerts(){
    const data=window.fdEquipmentCompliance||{};
    const assets=data.assets||[],docs=data.documents||[],ins=data.inspections||[];
    const alerts=[];
    assets.forEach(a=>{
      [["Inspection / test",a.next_inspection_due],["Expiration / retirement",a.expiration_date]].forEach(([kind,date])=>{
        const s=dateStatus(date);if(s)alerts.push({name:a.name+" — "+kind,date,status:s.label});
      });
    });
    docs.forEach(d=>{const s=dateStatus(d.expires_on);if(s)alerts.push({name:d.document_name+" — document expiration",date:d.expires_on,status:s.label});});
    const latest={};
    ins.forEach(x=>{const k=x.asset_id||x.id;if(!latest[k]||new Date(x.performed_at)>new Date(latest[k].performed_at))latest[k]=x;});
    Object.values(latest).forEach(x=>{
      const asset=assets.find(a=>a.id===x.asset_id);
      [["SCBA / equipment battery",x.battery_due_on],["SCBA cylinder hydrostatic test",x.cylinder_hydro_due]].forEach(([kind,date])=>{
        const s=dateStatus(date);if(s)alerts.push({name:(asset?.name||"Equipment")+" — "+kind,date,status:s.label});
      });
      if(x.result && x.result!=="passed")alerts.push({name:(asset?.name||"Equipment")+" — latest check requires follow-up",date:x.performed_at?.slice(0,10),status:"ACTION REQUIRED"});
    });
    alerts.sort((a,b)=>(a.date||"").localeCompare(b.date||""));
    let p=panelByHeading("Readiness Snapshot");if(!p)return;
    const box=document.createElement("div");box.className="panel";
    const h=document.createElement("h2");h.textContent="Expiration & Testing Alerts";box.appendChild(h);
    if(!alerts.length){const t=document.createElement("p");t.className="small";t.textContent="No overdue or next-30-day expiration dates are recorded. Keep records current.";box.appendChild(t);}
    else alerts.forEach(x=>{
      const r=document.createElement("div");r.className="record";
      const top=document.createElement("div");top.className="rowline";
      const name=document.createElement("strong");name.textContent=x.name;
      const status=document.createElement("span");status.className="pill "+(x.status==="ACTION REQUIRED"||x.status==="OVERDUE"?"bad":"");status.textContent=x.status;
      top.append(name,status);r.appendChild(top);
      const meta=document.createElement("p");meta.textContent="Due / recorded: "+(x.date||"Date not entered");r.appendChild(meta);box.appendChild(r);
    });
    p.after(box);
  }
  function editAsset(id){
    if(!isChief())return showError(new Error("Chief-level access is required."));
    const a=(window.fdEquipmentCompliance.assets||[]).find(x=>x.id===id);if(!a)return;
    editingAssetId=id;
    const panel=panelByHeading("Add Department Asset / Supply");if(!panel)return;
    const values={eqName:a.name,eqCategory:a.category,eqTag:a.asset_tag,eqSerial:a.serial_number,eqManufacturer:a.manufacturer,eqModel:a.model,eqAssigned:a.assigned_to,eqLocation:a.location,eqCondition:a.condition_status,eqQty:a.quantity,eqMin:a.minimum_quantity,eqCost:a.unit_cost,eqReplace:a.replacement_cost,eqAcquired:a.acquired_on,eqManufactured:a.manufacture_date,eqDue:a.next_inspection_due,eqExpiry:a.expiration_date,eqNotes:a.notes};
    Object.entries(values).forEach(([id,v])=>{if(byId(id)&&v!==null&&v!==undefined)byId(id).value=v;});
    const save=panel.querySelector('button[onclick="fdEqSaveAsset()"]');if(save)save.textContent="Update Asset";
    if(!byId("eqCancelEdit")){const cancel=addButton(panel,"Cancel Edit",()=>{editingAssetId=null;fdEqRender();});cancel.id="eqCancelEdit";}
    byId("eqName")?.scrollIntoView({behavior:"smooth",block:"center"});
  }
  async function retireAsset(id){
    if(!isChief())return showError(new Error("Chief-level access is required."));
    if(!confirm("Retire this inventory record? Its inspection history will remain."))return;
    const {error}=await db.from("fd_equipment_assets").update({record_status:"retired"}).eq("id",id).eq("department_id",deptId());
    if(error)return showError(error);
    await loadEquipmentComplianceCenter();fdEqActiveTab="assets";fdEqRender();
  }
  function enhanceAssets(){
    const inventory=panelByHeading("Equipment Inventory");if(inventory){
      if(!inventory.querySelector("#fdEqCsv")){const b=addButton(inventory,"Export Inventory CSV",exportInventory);b.id="fdEqCsv";}
      if(isChief()){
        const records=inventory.querySelectorAll(".record");
        (window.fdEquipmentCompliance.assets||[]).forEach((a,i)=>{
          const r=records[i];if(!r||r.querySelector(".fdEqAssetActions"))return;
          const wrap=document.createElement("div");wrap.className="fdEqAssetActions rowline";
          addButton(wrap,"Edit",()=>editAsset(a.id));
          addButton(wrap,"Retire",()=>retireAsset(a.id));
          r.appendChild(wrap);
        });
      }
    }
  }
  function exportInventory(){
    const assets=window.fdEquipmentCompliance.assets||[];
    const fields=["name","category","asset_tag","serial_number","manufacturer","model","assigned_to","location","condition_status","record_status","quantity","minimum_quantity","unit_cost","replacement_cost","acquired_on","manufacture_date","next_inspection_due","expiration_date","notes"];
    const csv=[fields.join(","),...assets.map(a=>fields.map(k=>'"'+String(a[k]??"").replaceAll('"','""')+'"').join(","))].join("\r\n");
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
    const link=document.createElement("a");link.href=url;link.download="FD-ON-FIRE-equipment-inventory.csv";link.click();URL.revokeObjectURL(url);
  }
  async function uploadFile(file,path){
    if(!file)return null;
    if(file.size>26214400)throw new Error("Attachments must be 25 MB or smaller.");
    const {data,error}=await db.storage.from(BUCKET).upload(path,file,{upsert:false,contentType:file.type||"application/octet-stream"});
    if(error)throw error;return data.path||path;
  }
  async function openStorageFile(path){
    const {data,error}=await db.storage.from(BUCKET).createSignedUrl(path,300);
    if(error)throw error;window.open(data.signedUrl,"_blank","noopener");
  }
  function enhanceUploads(){
    const docPanel=byId("eqDocName")?.closest(".panel");
    if(docPanel && isChief())addFileInput(docPanel,"eqDocFile","ATTACH INSURANCE / REGISTRATION / LICENSE / CERTIFICATE (MAX 25 MB)");
    const checkPanel=byId("eqCheckAsset")?.closest(".panel");
    if(checkPanel)addFileInput(checkPanel,"eqCheckFile","ATTACH INSPECTION REPORT / TEST CERTIFICATE / PHOTO (MAX 25 MB)");
  }
  function exportGrantHtml(g){
    const assets=window.fdEquipmentCompliance.assets||[],docs=window.fdEquipmentCompliance.documents||[];
    const needs=assets.filter(a=>["poor","out_of_service"].includes(a.condition_status)||a.expiration_date&&new Date(a.expiration_date+"T00:00:00")<new Date()||a.next_inspection_due&&new Date(a.next_inspection_due+"T00:00:00")<new Date());
    const budgets=Array.isArray(g.budget_items)?g.budget_items:[];
    const money=v=>fdEqMoney(v);
    const tableRows=budgets.map(x=>"<tr><td>"+escapeHTML(x.item||"")+"</td><td>"+Number(x.quantity||0)+"</td><td>"+money(x.unit_cost)+"</td><td>"+money(Number(x.quantity||0)*Number(x.unit_cost||0))+"</td></tr>").join("");
    const needRows=needs.map(x=>"<tr><td>"+escapeHTML(x.name)+"</td><td>"+escapeHTML(x.category)+"</td><td>"+escapeHTML(x.condition_status)+"</td><td>"+money(x.replacement_cost||x.unit_cost)+"</td><td>"+escapeHTML(x.notes||"Inspection or expiration needs attention")+"</td></tr>").join("");
    const docRows=docs.map(x=>"<li>"+escapeHTML(x.document_name)+" — "+escapeHTML(x.document_type)+"; expires "+fdEqDate(x.expires_on)+"</li>").join("");
    return "<!doctype html><html><head><meta charset='utf-8'><title>"+escapeHTML(g.project_title)+"</title><style>body{font:14px Arial;line-height:1.5;color:#17202a;margin:36px}h1,h2{color:#17324d}table{border-collapse:collapse;width:100%;margin:12px 0}td,th{border:1px solid #bbb;padding:7px;text-align:left}small{color:#555}@media print{body{margin:16mm}}</style></head><body><h1>FD ON FIRE — Grant Project Readiness Package</h1><p><b>Project:</b> "+escapeHTML(g.project_title)+"<br><b>Funding program:</b> "+escapeHTML(g.funding_program||"Not specified")+"<br><b>Status:</b> "+escapeHTML(g.status)+"<br><b>Prepared:</b> "+new Date().toLocaleDateString()+"</p><h2>Project Description</h2><p>"+escapeHTML(g.project_description||"Not entered")+"</p><h2>Statement of Need</h2><p>"+escapeHTML(g.statement_of_need||"Not entered")+"</p><h2>Community Impact</h2><p>"+escapeHTML(g.community_impact||"Not entered")+"</p><h2>Department Service Profile</h2><table><tr><th>Annual calls</th><th>Population served</th><th>Coverage area</th><th>Mutual aid responses</th><th>Volunteer firefighters</th></tr><tr><td>"+Number(g.annual_call_volume||0)+"</td><td>"+Number(g.population_served||0)+"</td><td>"+Number(g.coverage_area_sq_mi||0)+" sq mi</td><td>"+Number(g.mutual_aid_responses||0)+"</td><td>"+Number(g.volunteer_staffing_count||0)+"</td></tr></table><h2>Project Budget</h2><table><tr><th>Item</th><th>Quantity</th><th>Unit cost</th><th>Line total</th></tr>"+tableRows+"</table><p><b>Requested:</b> "+money(g.requested_amount)+" · <b>Department match:</b> "+money(g.department_match)+" · <b>Deadline:</b> "+fdEqDate(g.application_deadline)+"</p><h2>Documented Equipment Needs</h2>"+(needRows?"<table><tr><th>Equipment</th><th>Category</th><th>Condition</th><th>Replacement estimate</th><th>Notes</th></tr>"+needRows+"</table>":"<p>No replacement needs are currently flagged.</p>")+"<h2>Department Documents</h2><ul>"+docRows+"</ul><h2>Supporting Notes</h2><p>"+escapeHTML(g.supporting_notes||"Not entered")+"</p><hr><small>Planning aid only. Verify facts, vendor quotes, program eligibility, match requirements, applicable standards and application instructions. This document is not a grant award or compliance certification.</small></body></html>";
  }
  function exportGrant(id,mode){
    const g=(window.fdEquipmentCompliance.grants||[]).find(x=>x.id===id);if(!g)return showError(new Error("Grant project not found."));
    const html=exportGrantHtml(g);
    if(mode==="print"){
      const w=window.open("","_blank");if(!w)return showError(new Error("Allow pop-ups to print or save this report as PDF."));
      w.document.open();w.document.write(html);w.document.close();w.onload=()=>w.print();return;
    }
    const url=URL.createObjectURL(new Blob([html],{type:"application/msword"}));
    const a=document.createElement("a");a.href=url;a.download=(g.project_title||"grant-project").replace(/[^a-z0-9-_]+/gi,"-")+".doc";a.click();URL.revokeObjectURL(url);
  }
  function enhanceGrants(){
    const p=panelByHeading("Saved Grant Projects");if(p){
      const records=p.querySelectorAll(".record");
      (window.fdEquipmentCompliance.grants||[]).forEach((g,i)=>{
        const r=records[i];if(!r||r.querySelector(".fdEqGrantActions"))return;
        const wrap=document.createElement("div");wrap.className="fdEqGrantActions rowline";
        if(isChief())addButton(wrap,"Edit Project",()=>editGrant(g.id));
        addButton(wrap,"Export Word",()=>exportGrant(g.id,"doc"));
        addButton(wrap,"Print / Save PDF",()=>exportGrant(g.id,"print"));
        r.appendChild(wrap);
      });
    }
    const root=panelByHeading("Create Grant Project")?.parentElement;
    if(root && !root.querySelector("#fdEqGrantResources")){
      const p=document.createElement("div");p.className="panel";p.id="fdEqGrantResources";
      const h=document.createElement("h2");h.textContent="Grant Opportunity Resources";p.appendChild(h);
      const note=document.createElement("p");note.className="small";note.textContent="Program windows, eligible applicants, match rules and allowable costs change. Always open the official notice before planning a request.";p.appendChild(note);
      const links=[
        ["Indiana Department of Homeland Security — Current Grants","https://www.in.gov/dhs/grants-management/"],
        ["Indiana Fire & Public Safety Academy — Training Grants","https://www.in.gov/dhs/training/academy-grants/"],
        ["Indiana DNR — Volunteer Fire Assistance / Rural Departments","https://www.in.gov/dnr/forestry/grants-and-help/help-for-rural-fire-departments"],
        ["FEMA — Assistance to Firefighters Grants (AFG)","https://www.fema.gov/grants/preparedness/firefighters/assistance-grants"],
        ["FEMA — SAFER Grants","https://www.fema.gov/grants/preparedness/firefighters/safer-grants"],
        ["FEMA — Fire Prevention & Safety Grants","https://www.fema.gov/grants/preparedness/firefighters/fire-prevention-safety-grants"],
        ["FEMA GO — Apply for and manage FEMA grants","https://go.fema.gov/"],
        ["Grants.gov — Search Federal Opportunities","https://www.grants.gov/"]
      ];
      links.forEach(([label,url])=>{const row=document.createElement("p");const a=document.createElement("a");a.href=url;a.target="_blank";a.rel="noopener noreferrer";a.textContent=label+" ↗";row.appendChild(a);p.appendChild(row);});
      const checklistTitle=document.createElement("h3");checklistTitle.textContent="Before Submitting a Grant";p.appendChild(checklistTitle);
      const checklist=["Confirm the applicant and department are eligible; verify SAM.gov registration and UEI if required.","Collect current vendor quotes and an itemized budget for every requested item.","Document equipment age, condition, inspection failures, replacement dates and service impact.","Record annual calls, population served, response area, mutual-aid activity and volunteer staffing.","Confirm the required local match, match source, governing-board approval and procurement rules.","Gather support letters, insurance / tax-exempt documents and required training or certification records.","Read the current Notice of Funding Opportunity for deadlines, allowable costs, attachments and reporting rules."];
      const ul=document.createElement("ul");checklist.forEach(item=>{const li=document.createElement("li");li.textContent=item;ul.appendChild(li);});p.appendChild(ul);
      const vfa=document.createElement("p");vfa.className="small";vfa.textContent="Indiana Volunteer Fire Assistance has historically supported eligible rural / volunteer department safety gear, SCBA, turnout gear, communications, water-handling and training needs. The recent program description lists awards up to $5,000 with a 50% match, specific rural eligibility, and exclusions such as truck chassis and EMS supplies; check the current DNR notice before applying.";p.appendChild(vfa);
      root.appendChild(p);
    }
  }
  function editDocument(id){
    if(!isChief())return showError(new Error("Chief-level access is required."));
    const d=(window.fdEquipmentCompliance.documents||[]).find(x=>x.id===id);if(!d)return;
    editingDocumentId=id;
    const vals={eqDocName:d.document_name,eqDocType:d.document_type,eqDocAgency:d.issuing_agency,eqDocNumber:d.reference_number,eqDocIssued:d.issued_on,eqDocExpires:d.expires_on,eqDocRenewal:d.renewal_due_on,eqDocUrl:d.document_url,eqDocNotes:d.notes};
    Object.entries(vals).forEach(([id,v])=>{const el=byId(id);if(el&&v!==null&&v!==undefined)el.value=v;});
    const p=byId("eqDocName")?.closest(".panel");const save=p?.querySelector('button[onclick="fdEqSaveDocument()"]');if(save)save.textContent="Update Department Document";
    if(p&&!byId("fdEqCancelDoc")){const b=addButton(p,"Cancel Edit",()=>{editingDocumentId=null;fdEqRender();});b.id="fdEqCancelDoc";}
    p?.scrollIntoView({behavior:"smooth",block:"start"});
  }
  function enhanceDocuments(){
    const p=panelByHeading("Document Register");if(!p)return;
    const docs=window.fdEquipmentCompliance.documents||[];
    p.querySelectorAll(".record").forEach((r,i)=>{
      const d=docs[i];if(!d)return;
      if(d.storage_path&&!r.querySelector(".fdEqOpenDoc")){const b=addButton(r,"Open Attached File",()=>openStorageFile(d.storage_path));b.classList.add("fdEqOpenDoc");}
      if(isChief()&&!r.querySelector(".fdEqEditDoc")){const b=addButton(r,"Edit Document",()=>editDocument(d.id));b.classList.add("fdEqEditDoc");}
    });
  }
  function enhanceInspectionHistory(){
    const p=panelByHeading("Inspection History");if(!p)return;
    const ins=window.fdEquipmentCompliance.inspections||[];
    p.querySelectorAll(".record").forEach((r,i)=>{
      const x=ins[i];if(!x||!x.storage_path||r.querySelector(".fdEqOpenInspectionFile"))return;
      const b=addButton(r,"Open Test Attachment",()=>openStorageFile(x.storage_path));b.classList.add("fdEqOpenInspectionFile");
    });
  }
  function editGrant(id){
    if(!isChief())return showError(new Error("Chief-level access is required."));
    const g=(window.fdEquipmentCompliance.grants||[]).find(x=>x.id===id);if(!g)return;
    editingGrantId=id;
    const vals={eqGrantTitle:g.project_title,eqGrantProgram:g.funding_program,eqGrantStatus:g.status,eqGrantDescription:g.project_description,eqGrantNeed:g.statement_of_need,eqGrantImpact:g.community_impact,eqGrantCalls:g.annual_call_volume,eqGrantPopulation:g.population_served,eqGrantArea:g.coverage_area_sq_mi,eqGrantMutualAid:g.mutual_aid_responses,eqGrantVolunteers:g.volunteer_staffing_count,eqGrantBudget:(g.budget_items||[]).map(x=>[x.item,x.quantity,x.unit_cost].join(" | ")).join("\n"),eqGrantAmount:g.requested_amount,eqGrantMatch:g.department_match,eqGrantDeadline:g.application_deadline,eqGrantNotes:g.supporting_notes};
    Object.entries(vals).forEach(([id,v])=>{const el=byId(id);if(el&&v!==null&&v!==undefined)el.value=v;});
    const p=panelByHeading("Create Grant Project");const save=p?.querySelector('button[onclick="fdEqSaveGrant()"]');if(save)save.textContent="Update Grant Project";
    if(p&&!byId("fdEqCancelGrant")){const b=addButton(p,"Cancel Edit",()=>{editingGrantId=null;fdEqRender();});b.id="fdEqCancelGrant";}
    p?.scrollIntoView({behavior:"smooth",block:"start"});
  }
  const baseSaveGrant=window.fdEqSaveGrant;
  if(typeof baseSaveGrant==="function")window.fdEqSaveGrant=async function(){
    if(!editingGrantId)return baseSaveGrant();
    if(!isChief())return showError(new Error("Chief-level access is required."));
    const row={project_title:fieldValue("eqGrantTitle"),funding_program:fieldValue("eqGrantProgram")||null,status:fieldValue("eqGrantStatus"),project_description:fieldValue("eqGrantDescription")||null,statement_of_need:fieldValue("eqGrantNeed")||null,community_impact:fieldValue("eqGrantImpact")||null,requested_amount:Number(fieldValue("eqGrantAmount")||0),department_match:Number(fieldValue("eqGrantMatch")||0),application_deadline:fieldValue("eqGrantDeadline")||null,annual_call_volume:Number(fieldValue("eqGrantCalls")||0),population_served:Number(fieldValue("eqGrantPopulation")||0),coverage_area_sq_mi:Number(fieldValue("eqGrantArea")||0),mutual_aid_responses:Number(fieldValue("eqGrantMutualAid")||0),volunteer_staffing_count:Number(fieldValue("eqGrantVolunteers")||0),budget_items:fieldValue("eqGrantBudget").split("\n").map(line=>line.split("|").map(v=>v.trim())).filter(v=>v[0]).map(v=>({item:v[0],quantity:Number(v[1]||1),unit_cost:Number(v[2]||0)})),supporting_notes:fieldValue("eqGrantNotes")||null};
    if(!row.project_title)return showError(new Error("Enter a project title."));
    const {error}=await db.from("fd_grant_projects").update(row).eq("id",editingGrantId).eq("department_id",deptId());
    if(error)return showError(error);
    editingGrantId=null;await loadEquipmentComplianceCenter();fdEqActiveTab="grants";fdEqRender();
  };
  function addGrantMetricsAndLinks(){enhanceGrants();}
  function enhance(){
    if(fdEqActiveTab==="overview")addAlerts();
    if(fdEqActiveTab==="assets")enhanceAssets();
    if(fdEqActiveTab==="documents"){enhanceUploads();enhanceDocuments();}
    if(fdEqActiveTab==="checks"){enhanceUploads();enhanceInspectionHistory();}
    if(fdEqActiveTab==="grants")addGrantMetricsAndLinks();
  }

  const baseRender=window.fdEqRender;
  if(typeof baseRender==="function")window.fdEqRender=function(){baseRender();enhance();};

  const baseSaveAsset=window.fdEqSaveAsset;
  if(typeof baseSaveAsset==="function")window.fdEqSaveAsset=async function(){
    if(!editingAssetId)return baseSaveAsset();
    if(!isChief())return showError(new Error("Chief-level access is required."));
    const row={name:fieldValue("eqName"),category:fieldValue("eqCategory"),asset_tag:fieldValue("eqTag")||null,serial_number:fieldValue("eqSerial")||null,manufacturer:fieldValue("eqManufacturer")||null,model:fieldValue("eqModel")||null,assigned_to:fieldValue("eqAssigned")||null,location:fieldValue("eqLocation")||null,condition_status:fieldValue("eqCondition"),quantity:Number(fieldValue("eqQty")||1),minimum_quantity:Number(fieldValue("eqMin")||0),unit_cost:Number(fieldValue("eqCost")||0),replacement_cost:Number(fieldValue("eqReplace")||0),acquired_on:fieldValue("eqAcquired")||null,manufacture_date:fieldValue("eqManufactured")||null,next_inspection_due:fieldValue("eqDue")||null,expiration_date:fieldValue("eqExpiry")||null,notes:fieldValue("eqNotes")||null};
    if(!row.name)return showError(new Error("Enter an equipment name."));
    const {error}=await db.from("fd_equipment_assets").update(row).eq("id",editingAssetId).eq("department_id",deptId());
    if(error)return showError(error);editingAssetId=null;await loadEquipmentComplianceCenter();fdEqActiveTab="assets";fdEqRender();
  };

  const baseSaveDoc=window.fdEqSaveDocument;
  if(typeof baseSaveDoc==="function")window.fdEqSaveDocument=async function(){
    const file=byId("eqDocFile")?.files?.[0],name=fieldValue("eqDocName");
    if(!file)return baseSaveDoc();
    if(file.size>26214400)return showError(new Error("Attachment exceeds the 25 MB limit."));
    const before=await db.from("fd_department_documents").select("id,created_at").eq("department_id",deptId()).eq("document_name",name).eq("created_by",currentUser.id).order("created_at",{ascending:false}).limit(1).maybeSingle();
    await baseSaveDoc();
    if(byId("eqDocMessage")?.textContent)return;
    const after=await db.from("fd_department_documents").select("id,created_at").eq("department_id",deptId()).eq("document_name",name).eq("created_by",currentUser.id).order("created_at",{ascending:false}).limit(1).maybeSingle();
    if(after.error||!after.data||after.data.id===before.data?.id)return;
    try{
      const path=deptId()+"/documents/"+after.data.id+"/"+Date.now()+"_"+file.name.replace(/[^a-zA-Z0-9._-]/g,"_");
      await uploadFile(file,path);
      const {error}=await db.from("fd_department_documents").update({storage_path:path,original_file_name:file.name,mime_type:file.type||null,file_size_bytes:file.size}).eq("id",after.data.id).eq("department_id",deptId());
      if(error)throw error;await loadEquipmentComplianceCenter();fdEqActiveTab="documents";fdEqRender();
    }catch(e){showError(e);}
  };

  const baseSaveDocumentWithUpload=window.fdEqSaveDocument;
  if(typeof baseSaveDocumentWithUpload==="function")window.fdEqSaveDocument=async function(){
    if(!editingDocumentId)return baseSaveDocumentWithUpload();
    if(!isChief())return showError(new Error("Chief-level access is required."));
    const id=editingDocumentId,file=byId("eqDocFile")?.files?.[0],old=(window.fdEquipmentCompliance.documents||[]).find(x=>x.id===id);
    const exp=fieldValue("eqDocExpires");
    const row={document_name:fieldValue("eqDocName"),document_type:fieldValue("eqDocType"),issuing_agency:fieldValue("eqDocAgency")||null,reference_number:fieldValue("eqDocNumber")||null,issued_on:fieldValue("eqDocIssued")||null,expires_on:exp||null,renewal_due_on:fieldValue("eqDocRenewal")||null,document_url:fieldValue("eqDocUrl")||null,notes:fieldValue("eqDocNotes")||null,status:exp&&new Date(exp+"T00:00:00")<new Date(new Date().toDateString())?"expired":"active"};
    if(!row.document_name)return showError(new Error("Enter a document name."));
    const {error}=await db.from("fd_department_documents").update(row).eq("id",id).eq("department_id",deptId());if(error)return showError(error);
    if(file){
      try{
        const path=deptId()+"/documents/"+id+"/"+Date.now()+"_"+file.name.replace(/[^a-zA-Z0-9._-]/g,"_");
        await uploadFile(file,path);
        const up=await db.from("fd_department_documents").update({storage_path:path,original_file_name:file.name,mime_type:file.type||null,file_size_bytes:file.size}).eq("id",id).eq("department_id",deptId());
        if(up.error)throw up.error;
        if(old?.storage_path)await db.storage.from(BUCKET).remove([old.storage_path]);
      }catch(e){return showError(e);}
    }
    editingDocumentId=null;await loadEquipmentComplianceCenter();fdEqActiveTab="documents";fdEqRender();
  };

  const baseSaveInspection=window.fdEqSaveInspection;
  if(typeof baseSaveInspection==="function")window.fdEqSaveInspection=async function(){
    const file=byId("eqCheckFile")?.files?.[0],asset=fieldValue("eqCheckAsset"),type=fieldValue("eqCheckType");
    if(!file)return baseSaveInspection();
    if(file.size>26214400)return showError(new Error("Attachment exceeds the 25 MB limit."));
    const before=await db.from("fd_equipment_inspections").select("id,created_at").eq("department_id",deptId()).eq("asset_id",asset).eq("inspection_type",type).eq("checked_by",currentUser.id).order("created_at",{ascending:false}).limit(1).maybeSingle();
    await baseSaveInspection();
    const after=await db.from("fd_equipment_inspections").select("id,created_at").eq("department_id",deptId()).eq("asset_id",asset).eq("inspection_type",type).eq("checked_by",currentUser.id).order("created_at",{ascending:false}).limit(1).maybeSingle();
    if(after.error||!after.data||after.data.id===before.data?.id)return;
    try{
      const path=deptId()+"/inspections/"+Date.now()+"_"+file.name.replace(/[^a-zA-Z0-9._-]/g,"_");
      await uploadFile(file,path);
      const {error}=await db.from("fd_equipment_inspections").update({storage_path:path}).eq("id",after.data.id).eq("department_id",deptId());
      if(error)throw error;await loadEquipmentComplianceCenter();fdEqActiveTab="checks";fdEqRender();
    }catch(e){showError(e);}
  };
})();