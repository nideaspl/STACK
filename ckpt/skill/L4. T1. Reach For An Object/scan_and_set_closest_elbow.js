/** 
    * Scans the elbow joint to find the closest valid distance to a specified object, filters out inconsistent or invalid readings, and sets the elbow to the closest position.
    */
   
async function scan_and_set_closest_elbow(object_name) {
    const joint = "elbow";
    const angle_step = 0.1; // Step size in radians for scanning
    const speed = 0.25; // Speed for joint rotation
    const max_retries = 3; // Maximum retries for joint rotation
    const min_valid_distance = 0.15; // Minimum valid distance in meters
    const max_distance_variation = 0.05; // Maximum allowed variation between consecutive readings

    let closest_distance = Infinity;
    let best_angle = null;

    // Get the current joint positions
    const jointPositions = await bot.getCurrentJointsPosition();
    if (!jointPositions || !jointPositions.data) {
        await bot.resetPosition();
        throw new Error("Failed to retrieve joint positions.");
    }

    const current_angle = jointPositions.data[joint[0]]; // Use the first letter of the joint name
    const angle_limits = {
        elbow: [0, 1.57]
    };

    const [min_angle, max_angle] = angle_limits[joint];

    let previous_distance = null;

    // Scan the joint within its range
    for (let angle = min_angle; angle <= max_angle; angle += angle_step) {
        if (angle < min_angle || angle > max_angle) continue;

        let success = false;
        for (let attempt = 0; attempt < max_retries; attempt++) {
            const rotateResult = await bot.rotateJointByName(joint, angle, speed);
            if (rotateResult.success) {
                success = true;
                break;
            }
            await sleep(500); // Wait before retrying
        }

        if (!success) {
            await bot.resetPosition();
            throw new Error(`Failed to rotate joint: ${joint} after ${max_retries} attempts.`);
        }

        await sleep(500); // Allow time for the joint to move

        const distanceResult = await bot.distanceBetweenObjects("robot", object_name);
        if (!distanceResult.success) continue;

        const current_distance = distanceResult.data;

        // Filter out invalid or inconsistent readings
        if (
            current_distance < min_valid_distance ||
            (previous_distance !== null && Math.abs(current_distance - previous_distance) > max_distance_variation)
        ) {
            previous_distance = current_distance;
            continue;
        }

        previous_distance = current_distance;

        if (current_distance < closest_distance) {
            closest_distance = current_distance;
            best_angle = angle;
        }
    }

    // Set the joint to the best angle
    if (best_angle !== null) {
        let success = false;
        for (let attempt = 0; attempt < max_retries; attempt++) {
            const setBestAngleResult = await bot.rotateJointByName(joint, best_angle, speed);
            if (setBestAngleResult.success) {
                success = true;
                break;
            }
            await sleep(500); // Wait before retrying
        }

        if (!success) {
            await bot.resetPosition();
            throw new Error(`Failed to set joint: ${joint} to best angle after ${max_retries} attempts.`);
        }
    } else {
        await bot.resetPosition();
        throw new Error(`Failed to find a valid position for joint: ${joint}`);
    }
}