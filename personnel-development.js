/* FD ON FIRE Personnel Development Center */
const pdcStages = ["applicant","interview","background","academy","probationary","accepted","declined","withdrawn"];
const pdcEsc = value => escapeHTML(value ?? "");
const pdcDate = value => value ? new Date(value+"T00:00:00").toLocaleDateString() : "—";

async function loadPersonnelDevelopment(){
  const chief=isChief(), department=deptId();
  const [membersResult, trainingResult, signoffResult, onboardingResult] = await Promise.all([
    db.from("department_members").select("user_id,role").eq("department_id",department).order("joined_at"),
    db.from("fd_training_records").select("id,user_id,course_name,completed_on,expires_on,hours,certificate_number").eq("department_id",department).order("completed_on",{ascending:false}).limit(300),
    db.from("fd_skill_signoffs").select("*").eq("department_id",department).order("requested_at",{ascending:false}).limit(300),
    db.from("fd_onboarding_tasks").select("*").eq("department_id",department).order("created_at",{ascending:false}).limit(300)
  ]);
  for(const result of [membersResult,trainingResult,signoffResult,onboardingResult]) if(result.error) throw result.error;
  const members=membersResult.data||[], ids=members.map(m=>m.user_id);
  let profiles=[];
  if(ids.length){const p=await db.from("profiles").select("id,full_name").in("id",ids);if(p.error)throw p.error;profiles=p.data||[];}
  const names={};profiles.forEach(p=>names[p.id]=p.full_name||"Department Member");
  const ownTraining=(trainingResult.data||[]).filter(r=>chief||r.user_id===currentUser.id);
  const ownSignoffs=(signoffResult.data||[]).filter(r=>chief||r.user_id===currentUser.id);
  const tasks=(onboardingResult.data||[]).filter(r=>chief||r.assigned_user_id===currentUser.id);
  const pending=(signoffResult.data||[]).filter(r=>r.status==="pending");
  const statusPill=(status)=>'<span class="pill '+(status==="approved"||status==="completed"||status==="accepted"?"good":status==="pending"||status==="in_progress"?"warn":"")+'">'+pdcEsc(String(status||"").replaceAll("_"," ").toUpperCase())+'</span>';
  const trainingRows=ownTraining.map(r=>'<div class="record"><b>'+pdcEsc(r.course_name)+'</b><p>Completed: '+pdcDate(r.completed_on)+' · Expires: '+pdcDate(r.expires_on)+' · '+Number(r.hours||0)+' hours</p><p class="small">Certificate: '+pdcEsc(r.certificate_number||"Not entered")+'</p></div>').join("")||noRecords("No training records are available yet.");
  const skillRows=ownSignoffs.map(r=>'<div class="record"><div class="rowline"><b>'+pdcEsc(r.skill_name)+'</b>'+statusPill(r.status)+'</div><p>'+pdcEsc(r.category)+' · Submitted '+pdcDate((r.requested_at||"").slice(0,10))+'</p><p class="small">'+pdcEsc(r.evidence_notes||"No evidence notes")+'</p>'+(chief&&r.status==="pending"?'<button class="btn secondary" onclick="reviewPdcSkill(\''+r.id+'\',\'approved\')">Approve</button> <button class="btn secondary" onclick="reviewPdcSkill(\''+r.id+'\',\'needs_review\')">Needs Review</button>':"")+(chief&&r.status!=="pending"&&r.chief_notes?'<p class="small">Chief notes: '+pdcEsc(r.chief_notes)+'</p>':"")+'</div>').join("")||noRecords("No skill sign-offs have been submitted.");
  const taskRows=tasks.map(t=>'<div class="record"><div class="rowline"><b>'+pdcEsc(t.task_title)+'</b>'+statusPill(t.status)+'</div><p>'+pdcEsc(t.category)+' · Assigned to '+pdcEsc(names[t.assigned_user_id]||"Unassigned")+' · Due '+pdcDate(t.due_on)+'</p><p class="small">'+pdcEsc(t.notes||"")+'</p>'+(chief?'<button class="btn secondary" onclick="setPdcTaskStatus(\''+t.id+'\',\'in_progress\')">In Progress</button> <button class="btn secondary" onclick="setPdcTaskStatus(\''+t.id+'\',\'completed\')">Complete</button> <button class="btn secondary" onclick="setPdcTaskStatus(\''+t.id+'\',\'waived\')">Waive</button>':"")+'</div>').join("")||noRecords("No onboarding requirements have been assigned to you.");
  const candidatePanel=chief?modulePanel("Recruitment & Retention",'<p class="small">Track applicants from first contact through acceptance. Applicant details are visible only to department chiefs.</p><div class="formgrid">'+inputField("pdcCandidateName","Applicant name","Full name")+inputField("pdcCandidatePhone","Phone","Phone number")+inputField("pdcCandidateEmail","Email","Email address","email")+selectField("pdcCandidateStage","Stage",pdcStages.map(s=>'<option value="'+s+'">'+s.replaceAll("_"," ")+'</option>').join(""))+textArea("pdcCandidateNotes","Notes","Interview notes, follow-up, next steps...")+'</div><button class="btn primary" onclick="addPdcCandidate()">Add Applicant</button><div id="pdcCandidateList"></div>'):"";
  const onboardingPanel=modulePanel("New Firefighter Onboarding",(chief?'<p class="small">Create a department checklist for orientation, policies, PPE issue, training, and probationary milestones.</p><div class="formgrid">'+selectField("pdcAssignedUser","Assign to",'<option value="">Unassigned / future member</option>'+members.map(m=>'<option value="'+m.user_id+'">'+pdcEsc(names[m.user_id])+'</option>').join(""))+inputField("pdcTaskTitle","Requirement","e.g. Department orientation")+inputField("pdcTaskCategory","Category","Orientation / PPE / Policies / Training")+inputField("pdcTaskDue","Due date","","date")+textArea("pdcTaskNotes","Instructions","What needs to be completed?")+'</div><button class="btn primary" onclick="addPdcTask()">Add Requirement</button>': '<p class="small">Your chief assigns onboarding requirements here. Contact a chief if an item needs correction.</p>')+'<div>'+taskRows+'</div>');
  const skillPanel=modulePanel("Firefighter Skills Passport",'<p class="small">Your existing training and certification records appear here, alongside chief-verified practical skill sign-offs. A pending request is not an approved qualification.</p><div class="formgrid">'+inputField("pdcSkillName","Skill","e.g. Ground ladder raise")+selectField("pdcSkillCategory","Category",'<option>Fireground</option><option>Apparatus</option><option>Rescue</option><option>EMS</option><option>Safety</option><option>Leadership</option>')+textArea("pdcSkillEvidence","Evidence / notes","Describe practice, drill, or instructor observation")+'</div><button class="btn primary" onclick="requestPdcSkill()">Submit Skill for Sign-off</button><h3>Skill Sign-offs</h3>'+skillRows+'<h3>Training & Certifications</h3>'+trainingRows);
  setModuleContent(modulePanel("Personnel Development Overview",'<div class="quickstats"><div class="stat"><b>'+ownTraining.length+'</b><span>TRAINING RECORDS</span></div><div class="stat"><b>'+ownSignoffs.filter(s=>s.status==="approved").length+'</b><span>APPROVED SKILLS</span></div><div class="stat"><b>'+tasks.filter(t=>t.status!=="completed"&&t.status!=="waived").length+'</b><span>OPEN REQUIREMENTS</span></div></div>')+skillPanel+onboardingPanel+candidatePanel+modulePanel("Chief Review Queue",chief?pending.map(r=>'<div class="record"><b>'+pdcEsc(names[r.user_id]||"Member")+' — '+pdcEsc(r.skill_name)+'</b><p>'+pdcEsc(r.category)+' · '+pdcEsc(r.evidence_notes||"")+'</p><button class="btn secondary" onclick="reviewPdcSkill(\''+r.id+'\',\'approved\')">Approve Skill</button></div>').join("")||noRecords("No pending skill sign-offs."):"Only department chiefs can review skill sign-offs."));
  if(chief) await loadPdcCandidates(names);
}
async function loadPdcCandidates(names={}){
 const {data,error}=await db.from("fd_recruitment_candidates").select("*").eq("department_id",deptId()).order("applied_on",{ascending:false});
 if(error)throw error;
 el("pdcCandidateList").innerHTML=(data||[]).map(c=>'<div class="record"><div class="rowline"><b>'+pdcEsc(c.full_name)+'</b><span class="pill">'+pdcEsc(c.stage.replaceAll("_"," ").toUpperCase())+'</span></div><p>'+pdcEsc(c.phone||"No phone")+' · '+pdcEsc(c.email||"No email")+'</p><p class="small">Applied '+pdcDate(c.applied_on)+' · '+pdcEsc(c.notes||"")+'</p><div class="field"><label>Update stage</label><select id="pdcStage_'+c.id+'" >'+pdcStages.map(s=>'<option value="'+s+'" '+(s===c.stage?"selected":"")+'>'+s.replaceAll("_"," ")+'</option>').join("")+'</select></div><button class="btn secondary" onclick="updatePdcCandidate(\''+c.id+'\')">Save Stage</button></div>').join("")||noRecords("No applicants are being tracked yet.");
}
async function addPdcCandidate(){
 const full_name=el("pdcCandidateName").value.trim();if(!full_name){msg("moduleMessage","Enter the applicant's name.");return;}
 const {error}=await db.from("fd_recruitment_candidates").insert({department_id:deptId(),full_name,phone:el("pdcCandidatePhone").value.trim()||null,email:el("pdcCandidateEmail").value.trim()||null,stage:el("pdcCandidateStage").value,notes:el("pdcCandidateNotes").value.trim()||null,created_by:currentUser.id});
 if(error){showError(error);return;}msg("moduleMessage","Applicant added.","success");await loadPersonnelDevelopment();
}
async function updatePdcCandidate(id){
 const stage=el("pdcStage_"+id).value;const {error}=await db.from("fd_recruitment_candidates").update({stage,updated_at:new Date().toISOString()}).eq("id",id).eq("department_id",deptId());
 if(error){showError(error);return;}msg("moduleMessage","Applicant stage updated.","success");await loadPersonnelDevelopment();
}
async function addPdcTask(){
 const task_title=el("pdcTaskTitle").value.trim();if(!task_title){msg("moduleMessage","Enter a requirement title.");return;}
 const {error}=await db.from("fd_onboarding_tasks").insert({department_id:deptId(),assigned_user_id:el("pdcAssignedUser").value||null,task_title,category:el("pdcTaskCategory").value.trim()||"Orientation",due_on:el("pdcTaskDue").value||null,notes:el("pdcTaskNotes").value.trim()||null,created_by:currentUser.id});
 if(error){showError(error);return;}msg("moduleMessage","Onboarding requirement added.","success");await loadPersonnelDevelopment();
}
async function setPdcTaskStatus(id,status){
 if(!isChief())return;const {error}=await db.from("fd_onboarding_tasks").update({status,completed_at:status==="completed"?new Date().toISOString():null,updated_at:new Date().toISOString()}).eq("id",id).eq("department_id",deptId());
 if(error){showError(error);return;}msg("moduleMessage","Onboarding requirement updated.","success");await loadPersonnelDevelopment();
}
async function requestPdcSkill(){
 const skill_name=el("pdcSkillName").value.trim();if(!skill_name){msg("moduleMessage","Enter the skill to submit.");return;}
 const {error}=await db.from("fd_skill_signoffs").insert({department_id:deptId(),user_id:currentUser.id,skill_name,category:el("pdcSkillCategory").value,evidence_notes:el("pdcSkillEvidence").value.trim()||null});
 if(error){showError(error);return;}msg("moduleMessage","Skill submitted for chief review. It is not approved yet.","success");await loadPersonnelDevelopment();
}
async function reviewPdcSkill(id,status){
 if(!isChief())return;const chief_notes=prompt("Optional chief review notes:")||null;
 const {error}=await db.from("fd_skill_signoffs").update({status,approved_by:status==="approved"?currentUser.id:null,approved_at:status==="approved"?new Date().toISOString():null,chief_notes}).eq("id",id).eq("department_id",deptId());
 if(error){showError(error);return;}msg("moduleMessage","Skill review saved.","success");await loadPersonnelDevelopment();
}
