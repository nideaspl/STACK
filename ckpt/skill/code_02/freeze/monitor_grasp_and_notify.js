/** 
    * Monitors whether an object drops from the robot's gripper and notifies the user if it does, using a threshold distance of 0.2 meters.
    */
   
async function monitor_grasp_and_notify(object_name) {
    await bot.resetPosition();
    await bot.startMonitoringObjects("robot", object_name);

    while (true) {
        const distance = await bot.distanceBetweenObjects("robot", object_name);

        if (distance > 0.2) { // Adjusted threshold for disappearance
            await bot.speakToHuman("The object has dropped from the gripper.");
            break;
        }

        await sleep(1000); // Check every second
    }
}