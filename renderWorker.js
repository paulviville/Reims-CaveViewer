import Cave from "./Cave/Cave.js";
import CaveHelper from "./Cave/CaveHelper.js";
import Screen from "./Cave/Screen.js";
import * as THREE from "./three/three.module.js";
// import VRPNController from "./VRPNController.js";
// import HoloCube from "./HoloCube/HoloCube.js";
// import HoloCubeDisplay from "./HoloCube/HoloCubeDisplay.js";
// import { remoteScene } from "./remoteScene.js";
// import Stats from './three/libs/stats.module.js';
// import SpatialAnnotations from "./SpatialAnnotations.js";


console.log("worker");

self.addEventListener("message", handleMessage )
// const stats = new Stats()
// console.log(stats)




function handleMessage ( message ) {
	// console.log(message);
	if(message.data.type === "monitorCanvas") {
		initRenderer(message.data.canvas);
	}
	if(message.data.type === "monitorCamera") {
		updateCamera(message.data.position, message.data.quaternion);
	}
	if(message.data.type === "caveCanvas") {
		console.log("caveCanvas")
		initCaveRenderer(message.data.canvas);
	}
	if(message.data.type === "caveCanvasResize") {
		console.log("caveCanvasResize")
		caveCanvasResize(message.data.width, message.data.height);
	}
	if(message.data.type === "caveCanvasLeft-L") {
		console.log("caveCanvasLeft-L")
		// initCaveRenderer(message.data.canvas);
	}

	switch ( message.data.type ) {
		case "monitorCanvas":
			initRenderer(message.data.canvas);
			break;
		case "caveCanvas":
			initCaveRenderer(message.data.canvas);
			break;
		case "monitorCamera":
			updateCamera(message.data.position, message.data.quaternion);
			break;
		default:
			console.warn("renderWorker: unknown message type");
	}	
}

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x55FFFF);
const camera = new THREE.PerspectiveCamera( 50, 4/3, 0.01, 50 );
camera.up.set(0, 0, 1)
console.log(camera)

const trackedCamera = new THREE.PerspectiveCamera( 50, 1.5, 0.01, 0.3 );
const trackedCameraHelper = new THREE.CameraHelper(trackedCamera);
scene.add(trackedCameraHelper);




///		2 ------ 3
///     | Screen |
///     0 ------ 1
const floorCorners = [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(4, 0, 0),
    new THREE.Vector3(0, 0, 4),
    new THREE.Vector3(4, 0, 4),
];

const leftCorners = [
    new THREE.Vector3(0, 0, 4),
    new THREE.Vector3(4, 0, 4),
    new THREE.Vector3(0, 2.5, 4),
    new THREE.Vector3(4, 2.5, 4),
];

const rightCorners = [
    new THREE.Vector3(4, 0, 4),
    new THREE.Vector3(4, 0, 0),
    new THREE.Vector3(4, 2.5, 4),
    new THREE.Vector3(4, 2.5, 0),
];

const screens = [
    new Screen(floorCorners),
    new Screen(leftCorners),
    new Screen(rightCorners),
]

const cave = new Cave(screens);
const stereoCameras = cave.stereoScreenCameras;
const caveHelper = new CaveHelper(cave);
scene.add(caveHelper)
caveHelper.hideStereoScreenCameraHelpers()

const textureWidth = 2048;
const textureHeight = 2048;
const renderSettings = {
	minFilter: THREE.NearestFilter,
	magFilter: THREE.NearestFilter,
	format: THREE.RGBAFormat,
	type: THREE.FloatType,
}

const renderTargetsL = {};
const renderTargetsR = {};
const screenTexturesL = {};
const screenTexturesR = {};
const camerasL = {};
const camerasR = {};



for( const face of ["x", "y", "z"] ) {
	renderTargetsL[face] = new THREE.WebGLRenderTarget(textureWidth, textureHeight, renderSettings);
	renderTargetsL[face].depthTexture = new THREE.DepthTexture(textureWidth, textureHeight);
	renderTargetsL[face].depthTexture.format = THREE.DepthFormat;
	renderTargetsL[face].depthTexture.type = THREE.FloatType;
	renderTargetsR[face] = new THREE.WebGLRenderTarget(textureWidth, textureHeight, renderSettings);
	renderTargetsR[face].depthTexture = new THREE.DepthTexture(textureWidth, textureHeight);
	renderTargetsR[face].depthTexture.format = THREE.DepthFormat;
	renderTargetsR[face].depthTexture.type = THREE.FloatType;

	screenTexturesL[face] = {
		texture: renderTargetsL[face].texture,
		depthTexture: renderTargetsL[face].depthTexture,
	}
	screenTexturesR[face] = {
		texture: renderTargetsR[face].texture,
		depthTexture: renderTargetsR[face].depthTexture,
	}

	camerasL[face] = new THREE.PerspectiveCamera();
	camerasL[face].matrixAutoUpdate = false;
	camerasR[face] = new THREE.PerspectiveCamera();
	camerasR[face].matrixAutoUpdate = false;
}

const pickingTextureWidth = 256;
const pickingTextureHeight = 256;
const pickingRenderTarget = new THREE.WebGLRenderTarget(pickingTextureWidth, pickingTextureHeight, renderSettings);
pickingRenderTarget.depthTexture = new THREE.DepthTexture(pickingTextureWidth, pickingTextureHeight);
pickingRenderTarget.depthTexture.format = THREE.DepthFormat;
pickingRenderTarget.depthTexture.type = THREE.FloatType;



const gridHelperTable = new THREE.GridHelper(10, 10, 0xAAAA00, 0xAAAA00);
// gridHelperTable.position.set(0, -0.125, 0)
const tableGroup = new THREE.Group;
const tablewire = new THREE.LineSegments(
	new THREE.EdgesGeometry(new THREE.CylinderGeometry(0.35, 0.6, 0.25, 8, 1)),
	new THREE.LineBasicMaterial({color: 0XAAAA00, linewidth: 3})
);
const table = new THREE.Mesh(
	new THREE.CylinderGeometry(0.3499, 0.5999, 0.2499, 8, 1),
	new THREE.MeshBasicMaterial({color: 0X000000, polygonOffset:10.5})
);
tableGroup.add(table, tablewire)
tableGroup.add(gridHelperTable);

// tableGroup.rotateX(Math.PI/2)
scene.add(tableGroup)
tableGroup.position.x += 2;
tableGroup.position.z += 2;



const debugStereo = new THREE.Group()
scene.add(debugStereo);
debugStereo.position.set(1, 0, 1)
const leftDebug = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 16, 16),
    new THREE.MeshBasicMaterial({color: 0xaa0000})
)
leftDebug.layers.set(1);
const rightDebug = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 16, 16),
    new THREE.MeshBasicMaterial({color: 0x0000aa})
)
rightDebug.layers.set(2);
debugStereo.add(leftDebug, rightDebug)


// const vrpnController = new VRPNController({
//     hands: {
//         left: {
//             right: ( state ) => {
//                 if( state == 0)
//                     return;
                
//                 // console.log(`left hand right button ${state}`)
//                 if (mode == 0) {
//                     viewScale.x += scaleSpeed;
//                     viewScale.y += scaleSpeed;
//                     viewScale.z += scaleSpeed;
//                     holoCube.viewScale = viewScale;
//                 } else if (mode == 1) {
//                     viewPosition.x += transSpeed;
//                     holoCube.viewPosition = viewPosition;
//                 }
//             },
//             left: ( state ) => {
//                 // console.log(`left hand left button ${state}`)
//                 // console.log(typeof(state))
//                 if( state == 0)
//                     return;

//                 if (mode == 0) {
//                     viewScale.x = Math.max(viewScale.x - scaleSpeed, 0.05);
//                     viewScale.y = Math.max(viewScale.y - scaleSpeed, 0.05);
//                     viewScale.z = Math.max(viewScale.z - scaleSpeed, 0.05);
//                     holoCube.viewScale = viewScale;
//                 } else if (mode == 1) {
//                     viewPosition.x -= transSpeed;
//                     holoCube.viewPosition = viewPosition;
//                 }
//             },
//             up: ( state ) => {
//                 if( state == 0)
//                     return;
                
//                 // console.log(`left hand up button ${state}`)
//                 if (mode == 0){
//                     viewScale[alts.left != 0 ? "y":"z"] += scaleSpeed;
//                     holoCube.viewScale = viewScale;
//                 }else if (mode == 1) {
//                     viewPosition[alts.left != 0 ? "y":"z"] += transSpeed;
//                     holoCube.viewPosition = viewPosition;
//                 }
//             },
//             down: ( state ) => {
//                 if( state == 0)
//                     return;
                
//                 // console.log(`left hand down button ${state}`)
//                 if (mode == 0){
//                     viewScale[alts.left != 0 ? "y":"z"] -= scaleSpeed;
//                     holoCube.viewScale = viewScale;
//                 }else if (mode == 1) {
//                     viewPosition[alts.left != 0 ? "y":"z"] -= transSpeed;
//                     holoCube.viewPosition = viewPosition;
//                 }
//             },

//             trigger: ( state ) => {
//                 console.log(`left hand trigger button ${state}`)
// 	            if(state == 0)
//                     spatialAnnotations.addAnnotation(closestPoint.clone());

//             },
//             mode: ( state ) => {
//                 console.log(`left hand mode button ${state}`)
//                 if(state != 0)
//                     mode = (mode + 1) % 2;
//                 console.log(mode)
//             },
//             stick: ( direction ) => {
//                 console.log(`left hand stick ${direction[0]} ${direction[1]}`)
//             },
//             alt: ( state ) => { alts.left = state; },
//             move: ( position, rotation ) => {
//                 leftHand.position.copy(position);
//                 leftHand.rotation.setFromQuaternion(rotation);
//                 // holoCubeDisplayL.setPickingRay
//                 ray.origin.copy(position);
//                 ray.direction.set(0,1,0).applyQuaternion(rotation);
//                 holoCubeDisplayL.setPickingRay(ray);
//                 holoCubeDisplayR.setPickingRay(ray);

//                 laserPointer.position.copy(position)
//                 laserPointer.rotation.setFromQuaternion(rotation)
//                 // console.log(leftHand)
//             },
//         },
//         right: {
//             right: ( state ) => {
//                 if( state == 0)
//                     return;
                
//                 console.log(`right hand right button ${state}`)
//                 if (mode == 0) {
//                     holoScale.x += scaleSpeed;
//                     holoScale.y += scaleSpeed;
//                     holoScale.z += scaleSpeed;
//                     holoCube.scale = holoScale;
//                 } else if (mode == 1) {
//                     holoPosition.x += transSpeed;
//                     holoCube.position = holoPosition;
//                 }
//             },
//             left: ( state ) => {
//                 if( state == 0)
//                     return;
                
//                 console.log(`right hand left button ${state}`)
//                 if (mode == 0){
//                     holoScale.x = Math.max(holoScale.x - scaleSpeed, 0.05);
//                     holoScale.y = Math.max(holoScale.y - scaleSpeed, 0.05);
//                     holoScale.z = Math.max(holoScale.z - scaleSpeed, 0.05);
//                     holoCube.scale = holoScale;
//                 } else if (mode == 1) {
//                     holoPosition.x -= transSpeed;
//                     holoCube.position = holoPosition;
//                 }
//             },
//             up: ( state ) => {
//                 if( state == 0)
//                     return;
                
//                 console.log(`right hand up button ${state}`)
//                 if (mode == 1) {
//                     holoPosition[alts.right != 0 ? "y":"z"] += transSpeed;
//                     holoCube.position = holoPosition;
//                 }
//             },
//             down: ( state ) => {
//                 if( state == 0)
//                     return;
                
//                 console.log(`right hand down button ${state}`)
//                 if (mode == 1) {
//                     holoPosition[alts.right != 0 ? "y":"z"] -= transSpeed;
//                     holoCube.position = holoPosition;
//                 }
//             },
//             trigger: ( state ) => {
//                 console.log(`right hand trigger button ${state}`)
//                 if(state == 1) {
//                     rightHeld = true;
//                     savedPosition.copy(holoCube.position);
//                     savedRotation.copy(holoCube.rotation);
//                     const rotInv =  rightHand.quaternion.clone().invert()
//                     savedRotation.premultiply(rotInv);
//                 } else {
//                     rightHeld = false;
//                     // holoCube.position = savedPosition;
//                     // holoCube.rotation = savedRotation;
//                 }
//             },
//             mode: ( state ) => {
//                 console.log(`right hand mode button ${state}`)
//                 if(state == 1)
//                     flipEyes();
//             },
//             stick: ( direction ) => {
//                 console.log(`right hand stick ${direction[0]} ${direction[1]}`)
//                 // const dir = new THREE.Vector3;
//             },
//             alt: ( state ) => { alts.right = state },
//             move: ( position, rotation ) => {
//                 rightHand.position.copy(position);
//                 rightHand.rotation.setFromQuaternion(rotation);
//                 if(rightHeld) {
//                     rayRight.origin.copy(position);
//                     rayRight.direction.set(0,1,0).applyQuaternion(rotation);
//                     holoCube.position = rightHand.position.clone().addScaledVector(rayRight.direction, 0.25);
//                     holoCube.rotation = rightHand.quaternion.clone().multiply(savedRotation );
//                 }
//             },
//         },
//     },
//     head: {
//         move: ( position, rotation ) => {
//             trackedCamera.position.copy(position);
//             trackedCamera.rotation.setFromQuaternion(rotation);
//             pickingCamera.rotation.setFromQuaternion(rotation);
//         },
//     }
// });








let renderer = undefined;
let renderLeft = true;

function initRenderer ( canvas ) {
	renderer = new THREE.WebGLRenderer({ canvas: canvas });
	camera.aspect = canvas.width / canvas.height;
	camera.updateProjectionMatrix();

	renderer.setAnimationLoop( () => {
		trackedCamera.updateProjectionMatrix();
		trackedCamera.updateWorldMatrix();
		trackedCameraHelper.update();


		cave.updateStereoScreenCameras(trackedCamera.matrixWorld.clone());
		caveHelper.updateStereoScreenCameraHelpers();


		renderer.setRenderTarget( null );


		if(renderLeft) {
			camera.layers.enable(1);
			camera.layers.disable(2);
		}
		else {
			camera.layers.enable(2);
			camera.layers.disable(1);
		}
		renderLeft = !renderLeft;
		scene.background = new THREE.Color(0xaaaaaa);



		renderer.render(scene, camera);


	})
}

let caveRenderer = undefined;
let caveCanvas = undefined;
function initCaveRenderer ( canvas ) {
	caveCanvas = canvas;
	caveRenderer = new THREE.WebGLRenderer({ canvas: canvas });
	caveRenderer.setScissorTest(true);
	caveRenderer.setAnimationLoop( () => {
		

		caveRenderer.setRenderTarget( null );


		const side = renderLeft ? "left" : "right";
		const viewWidth = canvas.width / 3;
		const viewHeight = canvas.height;

		caveHelper.visible = false;
		trackedCameraHelper.visible = false;
		scene.background = new THREE.Color(0X666666);
		
		for( let i = 0; i < 3; ++i ) {
			caveRenderer.setViewport(i * viewWidth, 0, viewWidth, viewHeight);
			caveRenderer.setScissor(i * viewWidth, 0, viewWidth, viewHeight);
			caveRenderer.render(scene, stereoCameras[i][side]);
		}

		caveHelper.visible = true;
		trackedCameraHelper.visible = true;

	})
}

function updateCamera ( position, quaternion ) {
	camera.position.fromArray(position);
	camera.quaternion.fromArray(quaternion);
	camera.updateMatrixWorld();
}

function caveCanvasResize ( width, height ) {
	console.log(width, height);
	caveCanvas.width = width;
	caveCanvas.height = height;
}

function flipEyes ( ) {
	renderLeft = !renderLeft;
}

// vrpnController.connect();