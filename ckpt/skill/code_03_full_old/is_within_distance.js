/**
 * Check whether the distance between two entities is below a threshold.
 * Returns: { valid: boolean, isClose: boolean, distance: number }
 */
async function is_within_distance(entityA, entityB, threshold) {
    const distance = await get_distance(entityA, entityB);

    if (distance === -1) {
        return {
            valid: false,
            isClose: false,
            distance: -1
        };
    }

    return {
        valid: true,
        isClose: distance < threshold,
        distance: distance
    };
}