/* FD ON FIRE Academy — built-in training question bank. No AI/API calls. */
(function(){
"use strict";
const seeds = {
fire: [
["What is the safest initial action when arriving at a reported structure fire?","Complete a scene size-up from a safe position and identify hazards","Enter immediately to locate the fire","Begin interior operations before confirming conditions","Park where the apparatus blocks other responders","A size-up identifies conditions, hazards, access, and resource needs before committing crews."],
["What does the term fire tetrahedron add to the fire triangle?","The chemical chain reaction","The building's structural load","The smoke layer","The ventilation opening","The tetrahedron describes heat, fuel, oxygen, and the sustaining chemical chain reaction."],
["Why should firefighters stay aware of changing smoke conditions?","Smoke conditions can indicate changing fire behavior and worsening hazards","Smoke color alone identifies every fuel involved","Smoke always moves toward the nearest exit","Smoke conditions do not change once crews arrive","Changing smoke volume, velocity, density, and pressure can signal changing conditions; interpret them with the full scene."],
["What is the purpose of a personnel accountability system?","To track who is operating, where they are assigned, and their status","To record only apparatus mileage","To replace radio communications","To determine incident cause","Accountability helps incident leaders know crew assignments and identify missing or unaccounted personnel."],
["When should a firefighter report an unsafe condition?","As soon as it is recognized, using the department's communication process","Only after the incident is over","Only if another member reports it first","Never if the crew is busy","Prompt reporting allows the team to reassess risk and take corrective action."],
["What is the primary purpose of a PASS device?","To alert others when a firefighter is motionless or manually activates it","To measure cylinder air pressure","To locate the fire room","To replace a radio","A PASS device is an emergency alert aid and does not replace accountability or radio procedures."],
["Why is a complete PPE inspection important before use?","Damage or missing components can reduce protection","It guarantees the wearer cannot be injured","It replaces training","It is needed only after exposure","Inspect PPE according to manufacturer and department procedures; remove damaged equipment from service."],
["What should a firefighter do if their SCBA low-air alarm activates?","Follow trained emergency procedures, notify the crew, and exit with the team","Ignore it if visibility is good","Remove the facepiece to conserve air","Continue deeper into the building","The alarm signals a critical air reserve; follow established exit and emergency procedures."],
["What is the purpose of a safety zone at an incident?","A location where personnel can remain clear of identified hazards","A place to store damaged equipment","An area inside the collapse zone","A substitute for incident command","Safety zones are selected to protect personnel from incident-specific hazards."],
["Why should crews avoid freelancing at an incident?","Uncoordinated actions increase risk and undermine accountability","It slows radio traffic only","It prevents members from using PPE","It is allowed when the incident is small","Work should be assigned and coordinated through the incident command structure."],
["What is the main purpose of ventilation coordination?","To coordinate openings and airflow with fire attack and incident strategy","To make every room fill with outside air","To eliminate the need for a hose line","To guarantee smoke-free conditions","Uncoordinated ventilation can change fire conditions and expose crews to additional hazards."],
["What does a charged hose line provide?","A ready water supply for the assigned fire attack or protection task","A replacement for SCBA","A means to ventilate the roof","A guarantee that all fire is extinguished","Hose lines must be supplied, staffed, and used according to the incident plan."],
["Why must ladder placement consider overhead hazards?","Power lines and other overhead hazards can create electrocution or contact risks","Ladders block radio signals","Overhead hazards affect only metal ladders","It is only a concern during rain","Maintain required clearances and follow utility and department safety procedures."],
["What is the purpose of a rapid intervention crew or team?","To be ready to assist or rescue firefighters in distress","To replace the incident commander","To perform routine overhaul","To handle public information","RIT/RIC readiness is a dedicated firefighter-rescue function under incident command."],
["What should be done when a building shows signs of possible structural instability?","Notify command, withdraw or reposition as directed, and maintain collapse-zone awareness","Continue working beneath the unstable area","Use the wall as a tool rest","Wait until a collapse occurs","Structural warning signs require immediate communication and risk reassessment."],
["Why is overhaul performed cautiously?","Hidden fire may remain and disturbed materials can create hazards","All hazards end when visible flames stop","Overhaul never requires PPE","It is only for property recovery","Overhaul can expose hidden fire, sharp objects, hazardous materials, and structural concerns."],
["What is the purpose of a 360-degree size-up when feasible and safe?","To gather information about all sides, access, fire conditions, and hazards","To delay calling for resources","To replace the initial radio report","To confirm the building is empty","A complete view can reveal conditions not visible from the arrival side."],
["How should a firefighter respond to an unfamiliar hazardous material placard?","Keep a safe distance, avoid contact, and relay identifying information to command","Touch the container to identify it","Move it away from the public","Assume it is harmless if there is no leak","Use appropriate references and trained hazmat resources; do not approach or handle unknown materials."],
["Why are rehabilitation and hydration important during extended incidents?","They help monitor and reduce heat stress and fatigue risks","They eliminate the need for medical monitoring","They are needed only in hot weather","They replace crew accountability","Rehab supports rest, hydration, and medical monitoring based on department procedures."],
["What should be included in a clear radio transmission?","Unit identity, location, concise message, and needed action","Personal opinions and unrelated details","Only the word 'help'","A long unstructured description","Clear, concise transmissions improve shared situational awareness."]
],
emr: [
["What is the first priority when approaching an emergency scene?","Check scene safety and use appropriate personal protective equipment","Immediately touch the patient","Begin treatment before identifying hazards","Move all bystanders into the work area","Scene safety and appropriate PPE come before patient contact."],
["What should an EMR do when a scene is unsafe?","Do not enter; move to safety and request appropriate resources","Enter quickly before conditions worsen","Ask the patient to remove the hazard","Ignore the hazard if wearing gloves","Do not become another patient; wait for the scene to be made safe by appropriate resources."],
["What is the purpose of a primary assessment?","Identify and address immediate life threats","Collect a complete medical history first","Determine the final diagnosis","Complete paperwork before care","The primary assessment focuses on immediate threats to life and guides urgent actions."],
["What should an EMR do when a patient is unresponsive and not breathing normally?","Activate the emergency response system, obtain an AED, and begin CPR per training","Give the patient food or drink","Wait several minutes to see if breathing returns","Place the patient in a chair","Follow current CPR/AED training and local protocols; abnormal or absent breathing is an emergency."],
["What is the purpose of an AED?","Analyze the heart rhythm and advise whether a shock is indicated","Measure blood pressure continuously","Provide oxygen","Diagnose every cause of unconsciousness","Use the AED as soon as available and follow its prompts and current training."],
["What should an EMR do for severe external bleeding?","Use trained bleeding-control measures and activate EMS promptly","Wash the wound for several minutes before controlling bleeding","Remove any embedded object","Delay care until a full history is obtained","Prompt bleeding control and rapid EMS activation are priorities; follow training and protocols."],
["What is a key sign that a patient may be in shock?","Altered mental status, pale or cool skin, and signs of poor perfusion","A normal conversation and warm dry skin only","An isolated minor bruise","A single normal measurement","Shock is a life-threatening problem; assess the whole patient and obtain EMS care promptly."],
["Why should an EMR avoid giving a patient food or drink during an emergency?","The patient may need advanced care and could aspirate","It always raises blood pressure","It prevents all allergic reactions","It replaces oxygen","Do not give oral intake unless specifically allowed by training and local protocol."],
["What is the safest approach to a suspected spinal injury?","Minimize unnecessary movement and follow spinal motion restriction training and EMS direction","Twist the patient's neck to test pain","Sit the patient up quickly","Assume no injury if the patient can move","Use current training and local protocol; avoid unnecessary movement while prioritizing airway and life threats."],
["What should an EMR do when a patient has difficulty breathing?","Assess breathing, position as appropriate, provide trained support, and request EMS","Give medication without authorization","Have the patient walk to improve breathing","Delay EMS until symptoms stop","Support breathing within EMR training and promptly involve higher-level EMS care."],
["What is the correct response to a possible opioid overdose with inadequate breathing?","Activate EMS, support ventilation/CPR as trained, and use naloxone only if trained and authorized","Let the patient sleep it off","Give food or drink","Wait for the patient to wake spontaneously","Respiratory support and EMS activation are critical; naloxone use depends on training and authorization."],
["What should be done for a patient having a seizure?","Protect from nearby hazards and do not restrain or place anything in the mouth","Hold the patient's arms and legs down","Put an object between the teeth","Give water during the seizure","Protect the patient from injury, monitor breathing, and seek EMS care."],
["What is an important action for a suspected stroke?","Recognize warning signs, note last-known-well time, and activate EMS promptly","Give the patient something to eat","Wait to see if facial droop resolves","Have the patient drive to hospital","Time-sensitive stroke care depends on rapid recognition and accurate last-known-well information."],
["What should an EMR do for a patient with a possible heart attack?","Recognize symptoms, keep the patient at rest, and activate EMS","Encourage exertion to test symptoms","Give someone else's medication","Delay care until pain is severe","Prompt EMS evaluation is important; medication assistance must follow training and local protocol."],
["Why is a SAMPLE history useful after immediate threats are addressed?","It organizes symptoms, allergies, medications, past history, last intake, and events","It replaces the primary assessment","It determines a definitive diagnosis","It is used only for trauma","A structured history helps communicate relevant information to arriving EMS."],
["What is the purpose of checking a patient's responsiveness?","To determine level of response and help guide immediate care","To decide whether the patient is insured","To identify the patient's occupation","To replace breathing assessment","Responsiveness is part of the initial assessment and should be paired with breathing and circulation checks."],
["What should an EMR do when a patient refuses care?","Assess and communicate concerns within training, involve EMS/medical direction as required, and document per policy","Force treatment on a competent adult","Leave without telling anyone","Promise there are no risks","Refusal processes are governed by law, training, and local protocols; seek appropriate EMS/medical direction."],
["What is the safest way to approach a patient with a possible contagious illness?","Use appropriate PPE and follow infection-prevention procedures","Skip hand hygiene if gloves are worn","Reuse disposable PPE","Touch the face while wearing contaminated gloves","Standard precautions and appropriate PPE reduce exposure risk."],
["Why should an EMR give a concise handoff to arriving EMS?","It transfers findings, care provided, changes, and relevant history","It replaces the written report","It should include guesses rather than observations","It is unnecessary if the patient is awake","A structured handoff helps EMS continue care without losing important information."],
["What should an EMR do if a patient becomes less responsive?","Reassess immediate life threats, notify EMS, and provide care within training","Assume the patient is sleeping","Stop monitoring the patient","Give oral fluids","A change in mental status may signal deterioration and requires prompt reassessment."]
],
emt: [
["What is the primary goal of the EMT primary assessment?","Identify and manage immediate life threats","Obtain a complete history before treatment","Determine a final hospital diagnosis","Complete billing information","The primary assessment identifies threats to airway, breathing, circulation, and mental status."],
["What should an EMT do when breathing is inadequate?","Provide ventilatory support with appropriate equipment and reassess","Apply oxygen only and wait","Encourage the patient to walk","Delay care until pulse oximetry is available","Inadequate ventilation requires support within EMT training and local protocol."],
["What is the purpose of suctioning an airway?","Remove fluids or material that obstruct the airway","Measure oxygen saturation","Deliver medication into the lungs","Treat chest pain","Suction is used when secretions or material interfere with airway patency."],
["When is an oropharyngeal airway generally appropriate?","For an unresponsive patient without a gag reflex, when indicated by training","For any conscious patient","For a patient actively gagging","Whenever a patient reports nausea","Use adjuncts only when indicated and within training; reassess airway and tolerance."],
["What is the key principle when using a bag-valve mask?","Create an effective seal and deliver appropriate ventilations while watching chest rise","Squeeze as fast and hard as possible","Ventilate only when oxygen saturation is low","Ignore visible chest movement","Effective BVM ventilation depends on airway positioning, seal, rate, and visible chest rise."],
["What does a low oxygen saturation reading mean in context?","Interpret it with the patient's appearance, breathing, perfusion, and device reliability","It always proves respiratory failure","It replaces the physical assessment","It is always accurate despite motion or poor perfusion","Pulse oximetry is one data point and may be affected by motion, perfusion, and other factors."],
["What should an EMT do for severe external bleeding?","Control bleeding promptly using appropriate trained methods","Wait for a blood pressure reading first","Remove an embedded object","Apply pressure only after transport begins","Rapid hemorrhage control is a priority; use methods appropriate to the wound and training."],
["What is the purpose of reassessment during patient care?","Detect changes and determine whether interventions are working","Repeat the patient history word for word","Replace documentation","Avoid further patient contact","Frequent reassessment helps identify deterioration and response to treatment."],
["What should an EMT do when a patient has signs of anaphylaxis?","Recognize a life threat, request ALS/EMS resources, and assist with epinephrine only as authorized","Wait for a rash to spread","Give oral fluids","Have the patient walk","Anaphylaxis can rapidly compromise airway and circulation; follow local medication-assistance protocols."],
["What is an important step for a diabetic patient with altered mental status?","Assess airway and breathing, obtain glucose if trained/equipped, and follow protocol","Assume every diabetic patient is hypoglycemic","Give oral sugar to an unconscious patient","Delay EMS activation","Evaluate the whole patient; oral glucose is not appropriate for someone unable to swallow safely."],
["What should an EMT do for a suspected opioid overdose with slow or absent breathing?","Support ventilation, activate appropriate resources, and administer naloxone per protocol","Give the patient a stimulant drink","Wait for a response before ventilating","Transport without reassessment","Ventilation is a priority; naloxone is used according to training and local protocol."],
["What is the purpose of a focused trauma assessment?","Evaluate injuries related to the chief complaint and mechanism","Replace scene size-up","Determine insurance coverage","Delay transport in every case","The assessment should be appropriate to patient condition, mechanism, and time-critical needs."],
["What is the safest action for an impaled object?","Stabilize it in place and avoid removing it","Pull it out to inspect the wound","Push it farther in","Move it repeatedly to assess depth","Removal can worsen injury; stabilize and follow trauma care protocols."],
["What should an EMT consider with a possible stroke?","Use a recognized stroke screen and establish last-known-well time","Give food to test swallowing","Wait for symptoms to resolve","Ask the patient to drive","Rapid recognition and time information help receiving clinicians make treatment decisions."],
["What is a key concern with chest pain and suspected acute coronary syndrome?","Prompt assessment, monitoring, and transport planning under local protocol","Encourage exertion to reproduce symptoms","Assume pain is not cardiac if it changes with position","Delay care until pain is unbearable","Chest discomfort can be life-threatening; follow BLS assessment and local protocols."],
["What is the correct approach to a patient with possible spinal injury?","Prioritize airway and life threats while applying indicated spinal motion restriction per protocol","Delay airway care to keep the neck still","Use a rigid collar for every patient regardless of assessment","Twist the neck to check range of motion","Spinal precautions should be guided by assessment, training, and local protocol, without delaying lifesaving care."],
["Why should an EMT document objective findings?","They provide a clear, factual record of assessment, care, and patient response","They make a diagnosis certain","They replace verbal handoff","They allow estimates to be recorded as facts","Accurate documentation distinguishes observed facts, reported history, interventions, and response."],
["What should an EMT do when a patient refuses transport?","Follow capacity/refusal procedures, explain risks, consult as required, and document carefully","Accept refusal without assessment","Threaten the patient into transport","Leave before communicating risks","Refusal procedures depend on law and local protocol; seek medical direction when required."],
["What is the purpose of a secondary assessment?","Identify additional problems after immediate life threats are addressed","Delay treatment of airway problems","Replace vital signs","Establish a definitive diagnosis","The secondary assessment is performed after urgent threats are managed and should not delay time-critical care."],
["What should guide an EMT's decision to request ALS?","Patient presentation, potential time-critical threats, and local dispatch/clinical protocols","Personal preference alone","Whether the call is close to the station","Whether the patient asks for a specific vehicle","Request additional resources based on patient needs and local protocols."]
]
};
const frames = [
(q)=>q,
(q)=>"During a skills review, which answer is correct? "+q,
(q)=>"A new team member asks: "+q,
(q)=>"Which choice best applies to this training point? "+q,
(q)=>"When reviewing safe practice, "+q,
(q)=>"Which statement should guide the responder? "+q,
(q)=>"In a routine training scenario, "+q,
(q)=>"Which option most accurately addresses this question? "+q,
(q)=>"A supervisor checks understanding: "+q,
(q)=>"Choose the best answer for this situation: "+q,
(q)=>"Which response is consistent with sound practice? "+q,
(q)=>"For this learning objective, "+q,
(q)=>"Which action or principle is most appropriate? "+q,
(q)=>"A learner is asked to explain this topic: "+q,
(q)=>"Select the safest and most appropriate answer: "+q
];
const bank={};
for(const category of Object.keys(seeds)){
  const entries=[];
  seeds[category].forEach((row,seedIndex)=>{
    const [question,correct,w1,w2,w3,explanation]=row;
    frames.forEach((frame,variant)=>{
      const options=[correct,w1,w2,w3];
      const shift=(seedIndex*3+variant)%4;
      const rotated=options.slice(shift).concat(options.slice(0,shift));
      entries.push({
        question:frame(question),
        options:rotated,
        correct_index:rotated.indexOf(correct),
        explanation,
        reference_note:"General training education. Follow current department policy, recognized training, medical direction, and applicable local protocols.",
        difficulty:variant<5?"beginner":variant<10?"intermediate":"advanced",
        topic:"Core skills and safe practice"
      });
    });
  });
  bank[category]=entries;
}
window.FD_ACADEMY_BANK=bank;
})();