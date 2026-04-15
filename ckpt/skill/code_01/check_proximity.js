/**
 * Check distance between robot and target.
 * Returns: { success: bool, distance: number }
 */
async function check_proximity(target, threshold) {
    const distance = await get_distance("robot", target);

    if (distance === -1) {
        return { success: false, distance: -1 };
    }

    return {
        success: distance < threshold,
        distance: distance
    };
}
