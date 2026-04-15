/**
 * Interactive performance composed of modular skills.
 */
async function interactive_performance(object_name) {
    await speak("Starting interactive performance.");

    await triangular_motion();
    await vertical_circular_motion();

    await reactive_light_control("human", 0.4, 10000);

    await receive_object(object_name);

    await speak("Performance completed.");
}
