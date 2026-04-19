/** 
    * Scans the base, shoulder, and elbow joints sequentially to find the closest distance to a specified object and sets each joint to the closest position, with retry mechanisms for joint rotation failures.
    */
   
async function scan_and_set_closest_joint(object_name) {
    const joints = ["base", "shoulder", "elbow"];
    const angle_step = 0.1; // Step size in radians for scanning
    const speed = 0.25; // Speed for joint rotation
    const max_retries = 3; // Maximum retries for joint rotation

    for (const joint of joints) {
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
            base: [-0.6, 0.6],
            shoulder: [0, 1.57],
            elbow: [0, 1.57],
        };

        const [min_angle, max_angle] = angle_limits[joint];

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
            if (distanceResult.success && distanceResult.data < closest_distance) {
                closest_distance = distanceResult.data;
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
}