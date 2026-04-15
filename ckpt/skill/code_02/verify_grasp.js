/**
 * Verify whether object is secured in gripper.
 */
async function verify_grasp(object_name, grasp_threshold = 0.2) {
    const distance = await get_distance("robot", object_name);

    if (distance === -1) {
        return { success: false, reason: "object_not_detected" };
    }

    if (distance < grasp_threshold) {
        return { success: true };
    }

    return { success: false, reason: "grasp_unstable" };
}
