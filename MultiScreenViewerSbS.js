import * as THREE from "./three/three.module.js";
import { OrbitControls } from "./three/controls/OrbitControls.js";
import ScreenWindow from "./Cave/ScreenWindow.js";

export default class MultiScreenViewerSbS {
	#worker;
	#camera;
	#caveWindow;
	#caveWindows = new Map( );

	constructor ( ) {
		console.log( `MultiScreenViewer - constructor` );

		window.addEventListener( "beforeunload", this.#beforeUnload.bind( this ) );
		
		this.#worker = new Worker( "./renderWorkerSbS.js", { type: "module" } );
		this.#worker.addEventListener( "error", ( event ) => { console.log( "worker error", event ); });
	
		this.#initializeMainWindow( );
		this.#initializeCaveWindows( );
	}

	#initializeMainWindow ( ) {
		const canvas = document.createElement( "canvas" );
		canvas.width = window.innerWidth;
		canvas.height = window.innerHeight;
		document.body.appendChild( canvas );

		const offScreenCanvas = canvas.transferControlToOffscreen( );
		this.#worker.postMessage({ type: "monitorCanvas", canvas: offScreenCanvas }, [offScreenCanvas] );

		const worldUp = new THREE.Vector3(0, 1, 0);
		this.#camera = new THREE.PerspectiveCamera( 70, 800/600, 0.1, 1 );
		this.#camera.up.copy(worldUp);
		this.#camera.position.set( -2, 4, -3 );
		this.#camera.lookAt(new THREE.Vector3(0, 0, 0));
		this.#camera.updateMatrixWorld()

		this.#worker.postMessage({ type: "monitorCamera", position: this.#camera.position.toArray(), quaternion: this.#camera.quaternion.toArray()});

		const controls = new OrbitControls(this.#camera, canvas);
		controls.addEventListener("change", () => {
			this.#worker.postMessage({ type: "monitorCamera", position: this.#camera.position.toArray(), quaternion: this.#camera.quaternion.toArray()});
			
		})
	}

	#initializeCaveWindows ( ) {
		const caveLL = new ScreenWindow({
			onLoad: ( name ) => {
				const offScreenCanvas = caveLL.canvas.transferControlToOffscreen( );
				this.#worker.postMessage({ type: "caveCanvas", canvas: offScreenCanvas }, [offScreenCanvas], name );
			},
			onResize: ( name ) => {
				this.#worker.postMessage({ type: "caveCanvasResize", width: caveLL.width, height: caveLL.height, name } );
			},
		}, "LL");
		const caveLR = new ScreenWindow({
			onLoad: ( name ) => {
				const offScreenCanvas = caveLR.canvas.transferControlToOffscreen( );
				this.#worker.postMessage({ type: "caveCanvas", canvas: offScreenCanvas }, [offScreenCanvas], name );
			},
			onResize: ( name ) => {
				this.#worker.postMessage({ type: "caveCanvasResize", width: caveLR.width, height: caveLR.height, name } );
			},
		}, "LR");
		const caveRL = new ScreenWindow({
			onLoad: ( name ) => {
				const offScreenCanvas = caveRL.canvas.transferControlToOffscreen( );
				this.#worker.postMessage({ type: "caveCanvas", canvas: offScreenCanvas }, [offScreenCanvas], name );
			},
			onResize: ( name ) => {
				this.#worker.postMessage({ type: "caveCanvasResize", width: caveRL.width, height: caveRL.height, name } );
			},
		}, "RL");
		const caveRR = new ScreenWindow({
			onLoad: ( name ) => {
				const offScreenCanvas = caveRR.canvas.transferControlToOffscreen( );
				this.#worker.postMessage({ type: "caveCanvas", canvas: offScreenCanvas }, [offScreenCanvas], name );
			},
			onResize: ( name ) => {
				this.#worker.postMessage({ type: "caveCanvasResize", width: caveRR.width, height: caveRR.height, name } );
			},
		}, "RR");
		const caveFL = new ScreenWindow({
			onLoad: ( name ) => {
				const offScreenCanvas = caveFL.canvas.transferControlToOffscreen( );
				this.#worker.postMessage({ type: "caveCanvas", canvas: offScreenCanvas }, [offScreenCanvas], name );
			},
			onResize: ( name ) => {
				this.#worker.postMessage({ type: "caveCanvasResize", width: caveFL.width, height: caveFL.height, name } );
			},
		}, "FL");
		const caveFR = new ScreenWindow({
			onLoad: ( name ) => {
				const offScreenCanvas = caveFR.canvas.transferControlToOffscreen( );
				this.#worker.postMessage({ type: "caveCanvas", canvas: offScreenCanvas }, [offScreenCanvas], name );
			},
			onResize: ( name ) => {
				this.#worker.postMessage({ type: "caveCanvasResize", width: caveFR.width, height: caveFR.height, name } );
			},
		}, "FR");

		this.#caveWindows.set( "LL", caveLL );
		this.#caveWindows.set( "LR", caveLR );
		this.#caveWindows.set( "RL", caveRL );
		this.#caveWindows.set( "RR", caveRR );
		this.#caveWindows.set( "FL", caveFL );
		this.#caveWindows.set( "FR", caveFR );

		this.#caveWindows.forEach( cw => cw.open() );
	}

	#beforeUnload ( ) {
		this.#caveWindows.forEach( cw => cw.close() );
	}
}