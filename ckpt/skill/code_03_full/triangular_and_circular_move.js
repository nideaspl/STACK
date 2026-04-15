/**
 * Skill to do a triangular motion horizontally, followed by a vertical circular motion.
 */
async function triangular_and_circular_move() {
    await triangular_motion();
    await vertical_circular_motion();
}