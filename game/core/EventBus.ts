
type Callback = (payload?: any) => void;

export class EventBus {
    private listeners: Record<string, Callback[]> = {};

    on(event: string, callback: Callback) {
        if (!this.listeners[event]) {
            this.listeners[event] = [];
        }
        this.listeners[event].push(callback);
    }

    off(event: string, callback: Callback) {
        if (!this.listeners[event]) return;
        this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
    }

    emit(event: string, payload?: any) {
        if (!this.listeners[event]) return;
        this.listeners[event].forEach(cb => cb(payload));
    }
    
    // Helper to allow returning values from events (Synchronous queries)
    // Useful for UI asking "Can I buy this?"
    query<T>(event: string, payload?: any): T | undefined {
        // Returns the result of the first listener that returns a value
        // Note: This is a simplified implementation for this specific game usage
        // In a real generic bus, this might be handled differently.
        // For this architecture, we will allow direct System access instead of Query events for return values
        // to keep types simple, but the Bus handles void actions perfectly.
        return undefined; 
    }
}
