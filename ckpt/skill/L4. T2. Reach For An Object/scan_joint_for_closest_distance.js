/** 
    * Scans a specified joint (base, shoulder, or elbow) for the closest distance to a given object and sets the joint to the closest position.
    */
   
async function scan_joint_for_closest_distance(joint, object_name, steps = 5, speed = 0.1, wait_time = 1000) {
    const joint_limits = {
        base: [-0.6, 0.6],
        shoulder: [0, 1.57],
        elbow: [0, 1.57],
    };

    if (!joint_limits[joint]) {
        throw new Error(`Unsupported joint: ${joint}`);
    }

    const [min_limit, max_limit] = joint_limits[joint];
    let closest_distance = Infinity;
    let closest_position = null;

    const step_size = (max_limit - min_limit) / (steps - 1);

    for (let step = 0; step < steps; step++) {
        const angle = min_limit + step * step_size;

        // Rotate the joint to the current angle
        await bot.rotateJointByName(joint, angle, speed);

        // Wait for the specified time
        await sleep(wait_time);

        // Measure the distance to the object
        const distanceResult = await measure_distance_to_object(object_name);
        if (distanceResult.success && distanceResult.distance < closest_distance) {
            closest_distance = distanceResult.distance;
            closest_position = angle;
        }
    }

    // Set the joint to the position with the closest distance
    if (closest_position !== null) {
        await bot.rotateJointByName(joint, closest_position, speed);
    }

    return { success: true, closest_distance, closest_position };
}