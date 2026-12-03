import { env } from './config/env';
import type { Server } from 'node:http';
import mongoose from 'mongoose';
import app from './app';
import { connectDB } from './config/db';

let server: Server | undefined;

const shutdown = async (signal: string): Promise<void> => {
  console.log(`${signal} received. Shutting down gracefully...`);

  try {
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server?.close((err) => {
          if (err) {
            reject(err);
            return;
          }
          resolve();
        });
      });
    }

    await mongoose.connection.close();
    console.log('Server and MongoDB connection closed.');
    process.exit(0);
  } catch (error) {
    console.error('Error during shutdown:', error);
    process.exit(1);
  }
};

const startServer = async (): Promise<void> => {
  try {
    await connectDB();

    server = app.listen(env.PORT, () => {
      console.log(`TaskFlow API running in ${env.NODE_ENV} mode on port ${env.PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

process.on('SIGINT', () => {
  void shutdown('SIGINT');
});

process.on('SIGTERM', () => {
  void shutdown('SIGTERM');
});

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Promise Rejection:', reason);
  void shutdown('unhandledRejection');
});

void startServer();
