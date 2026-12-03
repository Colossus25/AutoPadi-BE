import { MigrationInterface, QueryRunner } from "typeorm";

// Pinned to a commit so the images can't change underneath us.
const LOGOS = "https://cdn.jsdelivr.net/gh/filippofilip95/car-logos-dataset@e3abce1356030bda9f4a611f632d96127ae1a93a/logos/optimized";

// [name, logo file]. null = no logo available; upload one from the admin dashboard.
const MAKES: [string, string | null][] = [
    ["Toyota", "toyota"], ["Honda", "honda"], ["Lexus", "lexus"], ["Mercedes-Benz", "mercedes-benz"],
    ["Hyundai", "hyundai"], ["Kia", "kia"], ["Nissan", "nissan"], ["Ford", "ford"], ["BMW", "bmw"],
    ["Audi", "audi"], ["Volkswagen", "volkswagen"], ["Peugeot", "peugeot"], ["Mazda", "mazda"],
    ["Mitsubishi", "mitsubishi"], ["Suzuki", "suzuki"], ["Chevrolet", "chevrolet"], ["Acura", "acura"],
    ["Infiniti", "infiniti"], ["Land Rover", "land-rover"], ["Jeep", "jeep"], ["Porsche", "porsche"],
    ["Volvo", "volvo"], ["Subaru", "subaru"], ["Renault", "renault"], ["Dodge", "dodge"], ["GMC", "gmc"],
    ["Innoson", null], ["GAC", null], ["Changan", "changan"], ["Chery", "chery"], ["JAC", "jac"],
    ["Geely", "geely"], ["Haval", "haval"], ["BYD", "byd"], ["Jetour", "jetour"], ["MG", "mg"],
    ["Isuzu", "isuzu"], ["Foton", "foton"], ["Sinotruk", "sinotruk"], ["Mack", "mack"], ["MAN", "man"],
    ["Scania", "scania"], ["Iveco", "iveco"], ["DAF", "daf"], ["Bajaj", null], ["TVS", null],
];

const VEHICLE_TYPES = ["Car", "SUV", "Bus", "Truck", "Motorcycle", "Tricycle (Keke)"];

const PRODUCT_VALUES: Record<string, string[]> = {
    type: VEHICLE_TYPES,
    body: ["Sedan", "SUV", "Crossover", "Hatchback", "Coupe", "Convertible", "Wagon", "Pickup", "Minivan", "Van", "Bus", "Truck"],
    fuel: ["Petrol", "Diesel", "Hybrid", "Electric", "CNG", "LPG"],
    colour: ["Black", "White", "Silver", "Grey", "Blue", "Red", "Green", "Brown", "Beige", "Gold", "Yellow", "Orange", "Purple", "Wine"],
    year: Array.from({ length: 2027 - 1995 + 1 }, (_, i) => String(1995 + i)),
};

export class SeedVehicleAttributes1777150000000 implements MigrationInterface {
    name = 'SeedVehicleAttributes1777150000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        const insert = (table: string, type: string, value: string) =>
            queryRunner.query(
                `INSERT INTO "${table}" ("attribute_type", "value")
                 SELECT $1::varchar, $2::varchar
                 WHERE NOT EXISTS (SELECT 1 FROM "${table}" WHERE "attribute_type" = $1::varchar AND LOWER("value") = LOWER($2::varchar))`,
                [type, value],
            );

        for (const [name, file] of MAKES) {
            await insert("product_attributes", "make", name);
            if (file) {
                // Also fills in makes an admin had already added, without overwriting a logo.
                await queryRunner.query(
                    `UPDATE "product_attributes" SET "logo" = $1 WHERE "attribute_type" = 'make' AND LOWER("value") = LOWER($2) AND "logo" IS NULL`,
                    [`${LOGOS}/${file}.png`, name],
                );
            }
        }
        for (const [type, values] of Object.entries(PRODUCT_VALUES)) {
            for (const value of values) await insert("product_attributes", type, value);
        }
        for (const value of VEHICLE_TYPES) await insert("service_attributes", "type_of_vehicles", value);
    }

    public async down(): Promise<void> {
        // Not reversible: seeded rows can't be told apart from ones admins added.
    }
}
