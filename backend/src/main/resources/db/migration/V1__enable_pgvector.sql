-- Enable pgvector extension for future RAG document embeddings.
-- Feature tables will be added in subsequent migrations once the ER schema is finalized.
CREATE EXTENSION IF NOT EXISTS vector;

