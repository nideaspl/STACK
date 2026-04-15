/** 
    * Detect the presence of a specified object and measure its distance to the robot gripper. Returns an object with detection status and distance in meters.
    */
   
async function detect_and_measure_object(object_name) {
    const distance = await get_distance(object_name, "robot_gripper");

    if (distance !== -1) {
        return {
            detected: true,
            distance: distance
        };
    } else {
        return {
            detected: false,
            distance: null
        };
    }
}