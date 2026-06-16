export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    process.on("unhandledRejection", (reason) => {
      console.error("[Agora Portal] unhandledRejection", reason);
    });

    process.on("uncaughtException", (error) => {
      console.error("[Agora Portal] uncaughtException", {
        message: error.message,
        stack: error.stack,
      });
    });
  }
}
