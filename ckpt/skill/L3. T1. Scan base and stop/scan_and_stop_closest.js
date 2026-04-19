/** 
    * Scans the base joint from -0.5 to 0.5 radians in 5 steps and stops at the closest distance between the robot gripper and the specified object.
    */
   
async function scan_and_stop_closest(object_name) {
    const steps = 5;
    const start_angle = -0.5;
    const end_angle = 0.5;
    const step_size = (end_angle - start_angle) / (steps - 1);
    let closest_distance = Infinity;
    let closest_angle = start_angle;

    for (let i = 0; i < steps; i++) {
        const current_angle = start_angle + i * step_size;
        await bot.rotateJointByName("base", current_angle, 0.25);
        const distanceResult = await bot.distanceBetweenObjects("gripper", object_name);

        if (distanceResult.success && distanceResult.data < closest_distance) {
            closest_distance = distanceResult.data;
            closest_angle = current_angle;
        }
    }

    // Rotate to the closest angle
    await bot.rotateJointByName("base", closest_angle, 0.25);
    return { success: true, closest_distance, closest_angle };
}