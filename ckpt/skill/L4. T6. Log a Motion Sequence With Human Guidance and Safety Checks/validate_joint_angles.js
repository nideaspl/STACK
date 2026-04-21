/** 
    * Validate joint angles against predefined limits.
    */
   
async function validate_joint_angles(position) {
    const angle_limits = {
        base: [-0.6, 0.6],
        shoulder: [0, 1.57],
        elbow: [0, 1.57],
        wrist: [-1.57, 1.57],
        roll: [-3.14, 3.14],
        hand: [1.08, 3.14],
    };

    for (const joint in angle_limits) {
        const [min, max] = angle_limits[joint];
        if (position[joint] < min || position[joint] > max) {
            return false;
        }
    }
    return true;
}