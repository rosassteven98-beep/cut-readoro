/**
 * Simple 2D Bin Packing - Shelf First Fit Algorithm
 * Updated for Finite Stock and Unpacked item tracking.
 */

class Packer {
    constructor(kerf = 0) {
        this.kerf = kerf;
        this.sheets = [];
        this.unpacked = []; // Items that didn't fit
    }

    // Add a stock sheet to the available supply
    addSheet(width, height, price = 0) {
        const sheet = new Sheet(width, height);
        sheet.price = price;
        this.sheets.push(sheet);
    }

    // Main optimization function
    fit(blocks) {
        // Sort blocks by height (descending) for better packing
        // We include kerf in the effective size of the block during placement check
        const itemsToPack = blocks.map(b => ({
            ...b,
            w: b.w + this.kerf, // Effective width for calc
            h: b.h + this.kerf, // Effective height for calc
            originalW: b.w,
            originalH: b.h
        })).sort((a, b) => b.h - a.h);

        // Try to pack each item
        for (const item of itemsToPack) {
            let fitted = false;

            // Try to fit in existing sheets in order
            for (const sheet of this.sheets) {
                if (sheet.pack(item)) {
                    fitted = true;
                    break;
                }
            }

            // If it didn't fit in ANY available sheet, it's unpacked
            if (!fitted) {
                this.unpacked.push(item);
            }
        }
    }
}

class Sheet {
    constructor(width, height) {
        this.width = width;
        this.height = height;
        this.shelves = []; // Rows
        this.usedSpace = 0;
        this.placements = [];
        this.price = 0;
    }

    pack(item) {
        // Validation: Item bigger than sheet?
        if (item.w > this.width || item.h > this.height) return false;

        // Try existing shelves
        for (const shelf of this.shelves) {
            if (shelf.canFit(item)) {
                const placement = shelf.add(item);
                this.addPlacement(placement, item);
                return true;
            }
        }

        // Create a new shelf
        const currentUsedHeight = this.shelves.reduce((sum, s) => sum + s.height, 0);

        // Can we create a shelf of this item's height?
        if (currentUsedHeight + item.h <= this.height) {
            const newShelf = new Shelf(this.width, item.h, currentUsedHeight);
            const placement = newShelf.add(item);
            this.shelves.push(newShelf);
            this.addPlacement(placement, item);
            return true;
        }

        return false;
    }

    addPlacement(rect, originalItem) {
        this.placements.push({
            x: rect.x,
            y: rect.y,
            w: originalItem.originalW, // Draw actual size
            h: originalItem.originalH,
            label: originalItem.label
        });
        this.usedSpace += (rect.w * rect.h);
    }
}

class Shelf {
    constructor(sheetWidth, height, yPosition) {
        this.sheetWidth = sheetWidth;
        this.height = height;
        this.y = yPosition;
        this.currentX = 0;
    }

    canFit(item) {
        // Fits width?
        if (this.currentX + item.w <= this.sheetWidth) {
            // Fits height? (Item height <= shelf height)
            if (item.h <= this.height) {
                return true;
            }
        }
        return false;
    }

    add(item) {
        const placement = {
            x: this.currentX,
            y: this.y,
            w: item.w,
            h: item.h
        };
        this.currentX += item.w;
        return placement;
    }
}
