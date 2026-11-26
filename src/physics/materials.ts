import * as CANNON from 'cannon-es';

/**
 * Physical materials and contact interactions for skateboarding physics in The Boardr Pro.
 * Accurately models urethane wheels on concrete, aluminum trucks on steel rails/coping,
 * silicon carbide grip tape, and maple wood deck sliding.
 */

export interface PhysicsMaterialRegistry {
  concrete: CANNON.Material;
  smoothCoping: CANNON.Material;
  steelRail: CANNON.Material;
  urethaneWheel: CANNON.Material;
  aluminumTruck: CANNON.Material;
  woodDeck: CANNON.Material;
  gripTape: CANNON.Material;
}

export function createSkatePhysicsMaterials(world: CANNON.World): {
  materials: PhysicsMaterialRegistry;
  contactMaterials: CANNON.ContactMaterial[];
} {
  // 1. Base Materials
  const concrete = new CANNON.Material('concrete');
  const smoothCoping = new CANNON.Material('smoothCoping');
  const steelRail = new CANNON.Material('steelRail');
  const urethaneWheel = new CANNON.Material('urethaneWheel');
  const aluminumTruck = new CANNON.Material('aluminumTruck');
  const woodDeck = new CANNON.Material('woodDeck');
  const gripTape = new CANNON.Material('gripTape');

  const materials: PhysicsMaterialRegistry = {
    concrete,
    smoothCoping,
    steelRail,
    urethaneWheel,
    aluminumTruck,
    woodDeck,
    gripTape,
  };

  // 2. Contact Interactions & Friction / Restitution properties
  const contactMaterials: CANNON.ContactMaterial[] = [];

  // Urethane Wheel (99A durometer) on Polished Concrete
  // Fast roll, subtle grip, realistic bounce
  const wheelConcrete = new CANNON.ContactMaterial(urethaneWheel, concrete, {
    friction: 0.05,
    restitution: 0.18,
    contactEquationStiffness: 1e7,
    contactEquationRelaxation: 3,
    frictionEquationStiffness: 1e6,
    frictionEquationRelaxation: 3,
  });
  contactMaterials.push(wheelConcrete);

  // Aluminum Truck on Steel Rail (Grinding!)
  // Very low friction, high grind slide speed, sparks emitted
  const truckSteelRail = new CANNON.ContactMaterial(aluminumTruck, steelRail, {
    friction: 0.07,
    restitution: 0.04,
    contactEquationStiffness: 1e8,
    contactEquationRelaxation: 2,
    frictionEquationStiffness: 1e6,
    frictionEquationRelaxation: 2,
  });
  contactMaterials.push(truckSteelRail);

  // Aluminum Truck on Metal Coping / Concrete Edge
  const truckCoping = new CANNON.ContactMaterial(aluminumTruck, smoothCoping, {
    friction: 0.09,
    restitution: 0.05,
    contactEquationStiffness: 1e8,
    contactEquationRelaxation: 2,
    frictionEquationStiffness: 1e6,
    frictionEquationRelaxation: 2,
  });
  contactMaterials.push(truckCoping);

  // Aluminum Truck on Flat Concrete (when bottoming out or dragging trucks)
  const truckConcrete = new CANNON.ContactMaterial(aluminumTruck, concrete, {
    friction: 0.35,
    restitution: 0.02,
  });
  contactMaterials.push(truckConcrete);

  // Wood Deck on Steel Rail (Boardslide & Lipslide!)
  // Smooth wooden slide with moderate friction
  const deckSteelRail = new CANNON.ContactMaterial(woodDeck, steelRail, {
    friction: 0.12,
    restitution: 0.08,
  });
  contactMaterials.push(deckSteelRail);

  // Wood Deck on Coping (Noseslide, Tailslide, Blunt)
  const deckCoping = new CANNON.ContactMaterial(woodDeck, smoothCoping, {
    friction: 0.14,
    restitution: 0.08,
  });
  contactMaterials.push(deckCoping);

  // Wood Deck on Concrete (Tail scrapes, nose dragging, bails)
  const deckConcrete = new CANNON.ContactMaterial(woodDeck, concrete, {
    friction: 0.45,
    restitution: 0.12,
  });
  contactMaterials.push(deckConcrete);

  // Wheel on Steel Rail (50-50 pinch or rail rides)
  const wheelSteelRail = new CANNON.ContactMaterial(urethaneWheel, steelRail, {
    friction: 0.08,
    restitution: 0.15,
  });
  contactMaterials.push(wheelSteelRail);

  // Register all contact materials in Cannon World
  for (const cm of contactMaterials) {
    world.addContactMaterial(cm);
  }

  // Set default contact behavior
  world.defaultContactMaterial.friction = 0.2;
  world.defaultContactMaterial.restitution = 0.1;
  world.defaultContactMaterial.contactEquationStiffness = 1e7;

  return { materials, contactMaterials };
}
