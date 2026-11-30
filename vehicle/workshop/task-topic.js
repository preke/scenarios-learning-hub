// Show the official course and topic next to the operation that uses it.
window.MotorTaskTopic=(host,taskKey,car,use)=>{
  if(!host)return;
  if(!use){
    host.hidden=true;
    delete host.dataset.moduleTopics;
    delete host.dataset.topicKey;
    host.replaceChildren();
    return;
  }
  const key=JSON.stringify([taskKey,use[0],use[1]]);
  if(host.dataset.topicKey===key)return;
  host.hidden=false;
  host.dataset.moduleTopics=taskKey;
  host.dataset.topicKey=key;
  host.replaceChildren(window.HubTopicRow(use));
};
