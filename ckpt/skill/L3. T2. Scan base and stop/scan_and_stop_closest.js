/** 
    * Scans the base joint from -0.5 to 0.5 radians in 5 steps, waits at each step for a specified time, calculates the distance between the robot gripper and a specified object, and stops at the closest distance after completing the scan.
    */
   
async function scan_and_stop_closest(object_name, radius_range, steps, wait_time_ms) {
    const step_size = (radius_range[1] - radius_range[0]) / (steps - 1);
    let closest_distance = Infinity;
    let closest_angle = null;

    for (let i = 0; i < steps; i++) {
        const current_angle = radius_range[0] + i * step_size;
        await bot.rotateJointByName("base", current_angle, 0.25);
        await sleep(wait_time_ms); // Wait for the robot to stabilize at the position

        const distanceResult = await bot.distanceBetweenObjects("gripper", object_name);

        if (distanceResult.success && distanceResult.data < closest_distance) {
            closest_distance = distanceResult.data;
            closest_angle = current_angle;
        }
    }

    if (closest_angle !== null) {
        await bot.rotateJointByName("base", closest_angle, 0.25);
    }

    return { success: true, closest_distance, closest_angle };
}