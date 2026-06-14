import numpy as np
from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity
import logging

logger = logging.getLogger(__name__)

class SemanticSearchEngine:
    _instance = None

    @classmethod
    def get_instance(cls):
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance

    def __init__(self):
        # Load a small, fast, and highly accurate embedding model
        logger.info("Loading sentence-transformers model 'all-MiniLM-L6-v2'...")
        self.model = SentenceTransformer('all-MiniLM-L6-v2')
        logger.info("Model loaded successfully.")

    def get_embedding(self, text: str) -> list[float]:
        """Converts text to a 384-dimensional vector."""
        return self.model.encode(text).tolist()

    def search(self, query: str, top_k: int = 10, queryset=None):
        """
        Takes a natural language query, converts it to a vector,
        and finds the closest tools in the database using cosine similarity.
        Optionally takes a pre-filtered Django QuerySet.
        """
        query_vector = np.array([self.get_embedding(query)])
        
        if queryset is not None:
            tools = list(queryset.exclude(embedding=[]))
        else:
            from core.models import Tool
            tools = list(Tool.objects.exclude(embedding=[]))
            
        if not tools:
            return []

        # Convert list of tool embeddings to a numpy array for fast matrix math
        tool_vectors = np.array([t.embedding for t in tools])
        
        # Calculate similarity (returns a 2D array, we take the first row)
        similarities = cosine_similarity(query_vector, tool_vectors)[0]
        
        # Get indices of top K most similar tools
        top_indices = np.argsort(similarities)[::-1][:top_k]
        
        # Build the final results with score
        results = []
        for idx in top_indices:
            score = similarities[idx]
            # Optional: Add a threshold so completely irrelevant tools don't show up
            if score > 0.15:
                results.append({
                    "tool": tools[idx],
                    "score": float(score)
                })
                
        return results

# Expose a singleton instance
embedder = SemanticSearchEngine.get_instance()
