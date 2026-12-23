import express from "express";
import { eventsRouter } from "./events/events-router.js";

export const createApp = () => {
  const app = express();

  app.use(express.json());
  app.use(eventsRouter);

  app.get("/health", (req, res) => {
    res.status(200).json({ status: "ok" });
  });

  return app;
};
