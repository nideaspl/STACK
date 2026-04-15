/** 
    * Checks grasp stability by performing a motion and verifying if the specified object remains within distance of the robot gripper.
    */
   
async function check_grasp_stability(object_name) {
    // Perform a motion to test grasp stability
    await bot.move(10, 0, 0, 0.25); // Move forward by 10 units

    // Check if the object is still within distance
    const result = await detect_and_measure_object(object_name);

    if (result.detected) {
        console.log(`${object_name} is still within distance: ${result.distance} meters.`);
        return { success: true, distance: result.distance };
    } else {
        console.log(`${object_name} is no longer within distance. Grasp might have failed.`);
        return { success: false, reason: "Object is no longer within distance." };
    }
}