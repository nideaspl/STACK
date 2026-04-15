/**
 * Receive object from human with failure detection.
 */
async function receive_object(object_name, grasp_threshold = 0.2) {
    await set_gripper("open");

    await speak(`Please place the ${object_name} in my gripper.`);
    await sleep(2000);

    await bot.countDownThreeTwoOne();
    await set_gripper("close");

    const result = await verify_grasp(object_name, grasp_threshold);

    if (result.success) {
        await speak(`${object_name} secured.`);
        return { success: true };
    } else {
        await speak(`Failed to secure ${object_name}.`);
        return { success: false };
    }
}
