"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SecretManager = void 0;
class SecretManager {
    /**
     * Retrieves a secret value based on the provided location string.
     * Location format can be:
     * - "env:VARIABLE_NAME" - retrieves from environment variable
     * - "vault:secret_path" - would retrieve from a vault (not implemented yet)
     * - Direct value (for development/testing only)
     */
    static async getSecret(location) {
        if (!location) {
            throw new Error('Secret location is required');
        }
        // Handle environment variable secrets
        if (location.startsWith('env:')) {
            const envVar = location.substring(4);
            const value = process.env[envVar];
            if (!value) {
                throw new Error(`Environment variable ${envVar} not found`);
            }
            return value;
        }
        // Handle vault secrets (placeholder for future implementation)
        if (location.startsWith('vault:')) {
            throw new Error('Vault secret retrieval not implemented yet');
        }
        // For development/testing, allow direct values
        // In production, this should be disabled
        if (process.env.NODE_ENV === 'development') {
            console.warn('Using direct secret value. This should not be used in production.');
            return location;
        }
        throw new Error(`Invalid secret location format: ${location}`);
    }
    /**
     * Retrieves multiple secrets in parallel
     */
    static async getSecrets(locations) {
        const results = {};
        await Promise.all(Object.entries(locations).map(async ([key, location]) => {
            try {
                results[key] = await this.getSecret(location);
            }
            catch (error) {
                console.error(`Failed to retrieve secret for ${key}:`, error);
                throw error;
            }
        }));
        return results;
    }
}
exports.SecretManager = SecretManager;
