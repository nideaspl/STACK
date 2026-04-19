/** 
    * Scans the base from a specified radius range in steps, waits at each step, and stops at the closest distance between the robot gripper and a specified object.
    */
   
async function scan_and_stop_at_closest(object_name, radius_range, steps) {
    const [min_radius, max_radius] = radius_range;
    const step_size = (max_radius - min_radius) / (steps - 1);
    let closest_distance = Infinity;
    let closest_angle = null;

    for (let i = 0; i < steps; i++) {
        const current_angle = min_radius + i * step_size;
        await bot.rotateJointByName("base", current_angle, 0.25);
        await sleep(2000); // Wait for 2 seconds to ensure the robot reaches the position
        const distanceResult = await bot.distanceBetweenObjects("gripper", object_name);

        if (distanceResult.success && distanceResult.data < closest_distance) {
            closest_distance = distanceResult.data;
            closest_angle = current_angle;
        }
    }

    if (closest_angle !== null) {
        await bot.rotateJointByName("base", closest_angle, 0.25);
    } else {
        await bot.resetPosition();
        throw new Error("Failed to find the closest distance.");
    }
}