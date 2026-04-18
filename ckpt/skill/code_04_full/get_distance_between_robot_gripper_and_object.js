/** 
    * Measures the distance between the robot's gripper (referred to as 'robot') and a specified object.
    */
   
async function get_distance_between_robot_gripper_and_object(object) {
    const robotReferencePoint = 'robot'; // Renamed to 'robot' for clarity

    await bot.startMonitoringObject(object);
    await bot.startMonitoringObject(robotReferencePoint);

    const distance = await bot.distanceBetweenObjects(robotReferencePoint, object);

    if (distance === -1) {
        return { success: false, reason: "Object not detected in the field of view." };
    }

    return { success: true, distance: distance };
}