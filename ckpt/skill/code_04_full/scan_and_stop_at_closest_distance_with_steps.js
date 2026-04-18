/** 
    * Scans a specified joint from start to end radians in a given number of steps and stops at the closest distance between the robot gripper and a specified object.
    */
   
async function scan_and_stop_at_closest_distance_with_steps(jointName, startRadians, endRadians, steps, objectName) {
    let closestDistance = Infinity;
    let closestJointAngle = startRadians;

    await bot.startMonitoringObject(objectName);
    await bot.startMonitoringObject('robot');

    const stepSize = (endRadians - startRadians) / (steps - 1);

    for (let i = 0; i < steps; i++) {
        const currentJointAngle = startRadians + i * stepSize;
        await bot.setByJointName(jointName, currentJointAngle, 0.25);

        const { success, distance } = await get_distance_between_robot_gripper_and_object(objectName);
        if (success && distance < closestDistance) {
            closestDistance = distance;
            closestJointAngle = currentJointAngle;
        }
    }

    // Move to the position with the closest distance
    await bot.setByJointName(jointName, closestJointAngle, 0.25);
    await bot.speakToHuman(`Closest distance to the ${objectName} is ${closestDistance.toFixed(2)} meters.`);
}