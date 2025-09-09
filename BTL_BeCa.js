var VSHADER_SOURCE =
    'attribute vec4 a_Position;\n' +
    'attribute vec2 a_TexCoord;\n' +
    'uniform mat4 u_xformMatrix;\n' +
    'varying vec2 v_TexCoord;\n' +
    'void main() {\n' +
    '  gl_Position = u_xformMatrix * a_Position;\n' +
    '  v_TexCoord = a_TexCoord;\n' +
    '}\n';

var FSHADER_SOURCE =
    'precision mediump float;\n' +
    'varying vec2 v_TexCoord;\n' +
    'uniform sampler2D u_Sampler;\n' +
    'uniform sampler2D u_SamplerVideo;\n' +
    'void main() {\n' +
    '  if (v_TexCoord.y < 0.999) {\n' + // Áp dụng ảnh cho nửa dưới
    '    gl_FragColor = texture2D(u_Sampler, v_TexCoord);\n' +
    '  } else {\n' + // Áp dụng video cho nửa trên
    '    gl_FragColor = texture2D(u_SamplerVideo, v_TexCoord);\n' +
    '  }\n' +
    '}\n';

var gl;
var u_Sampler, u_SamplerVideo, u_xformMatrix;
var textureImage, textureVideo;
var currentAngle = 0.0; 
var isRotating = true;
var direction = 1; // Hướng quay
var rotationSpeed = 0.25;     
var xformMatrix = new Matrix4(); 
var videoElement;

function main() {
    var canvas = document.getElementById('webgl');
    gl = getWebGLContext(canvas);

    // Lấy shader
    initShaders(gl, VSHADER_SOURCE, FSHADER_SOURCE)


    // Thiết lập buffer
    var n = initVertexBuffers(gl);

    // Lấy vị trí biến uniform
    u_xformMatrix = gl.getUniformLocation(gl.program, 'u_xformMatrix');
    u_Sampler = gl.getUniformLocation(gl.program, 'u_Sampler');
    u_SamplerVideo = gl.getUniformLocation(gl.program, 'u_SamplerVideo');

    // Khởi tạo texture
    textureImage = initTexturesForImage(gl, u_Sampler);
    textureVideo = initTexturesForVideo(gl, u_SamplerVideo);

    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0.5, 0.5, 0.5, 1);

    function tick() {
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        // Cập nhật góc quay
        if (isRotating) {
            currentAngle = (currentAngle + direction * rotationSpeed) % 360;
        }

        // Thiết lập ma trận xoay
        xformMatrix.setPerspective(30, canvas.width / canvas.height, 1, 100);
        xformMatrix.lookAt(5, 6, 10, 0, 0, 0, 0, 1, 0);
        xformMatrix.rotate(currentAngle, 0, 1, 0);  

        // Gửi ma trận xoay đến shader
        gl.uniformMatrix4fv(u_xformMatrix, false, xformMatrix.elements);

        // Vẽ bệ cá (ảnh)
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, textureImage);
        gl.uniform1i(u_Sampler, 0);
        gl.drawElements(gl.TRIANGLES, n / 2, gl.UNSIGNED_BYTE, 0);

        // Vẽ kính bể cá (video)
        updateVideoTexture(gl, textureVideo, videoElement);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, textureVideo);
        gl.uniform1i(u_SamplerVideo, 1);
        gl.drawElements(gl.TRIANGLES, n / 2, gl.UNSIGNED_BYTE, n / 2);

        requestAnimationFrame(tick);
    }

    tick();
}

function initVertexBuffers(gl) {
    var verticesTexCoords = new Float32Array([
        // Bệ đỡ (phần dưới)
        1.5, 0.2, 1.2,   1.0, 1.0,   -1.5, 0.2, 1.2,   0.0, 1.0,   -1.5, -0.2, 1.2,   0.0, 0.0,   1.5, -0.2, 1.2,   1.0, 0.0, // Mặt trước
        1.5, 0.2, -1.2,  1.0, 1.0,   -1.5, 0.2, -1.2,  0.0, 1.0,   -1.5, -0.2, -1.2,  0.0, 0.0,   1.5, -0.2, -1.2,  1.0, 0.0, // Mặt sau
        1.5, 0.2, 1.2,   1.0, 1.0,   1.5, 0.2, -1.2,   0.0, 1.0,   1.5, -0.2, -1.2,   0.0, 0.0,   1.5, -0.2, 1.2,   1.0, 0.0, // Mặt phải
        -1.5, 0.2, 1.2,  1.0, 1.0,   -1.5, 0.2, -1.2,  0.0, 1.0,   -1.5, -0.2, -1.2,  0.0, 0.0,   -1.5, -0.2, 1.2,  1.0, 0.0, // Mặt trái
        1.5, 0.2, 1.2,   1.0, 1.0,   -1.5, 0.2, 1.2,   0.0, 1.0,   -1.5, 0.2, -1.2,   0.0, 0.0,   1.5, 0.2, -1.2,  1.0, 0.0, // Mặt trên
        1.5, -0.2, 1.2,  1.0, 1.0,   -1.5, -0.2, 1.2,  0.0, 1.0,   -1.5, -0.2, -1.2,  0.0, 0.0,   1.5, -0.2, -1.2,  1.0, 0.0, // Mặt dưới

        // Khung bể cá (phần kính trên)
        1.3, 2.0, 1.0,   1.0, 1.0,   -1.3, 2.0, 1.0,   0.0, 1.0,   -1.3, 0.2, 1.0,   0.0, 0.0,   1.3, 0.2, 1.0,   1.0, 0.0, // Mặt trước
        1.3, 2.0, -1.0,  1.0, 1.0,   -1.3, 2.0, -1.0,  0.0, 1.0,   -1.3, 0.2, -1.0,  0.0, 0.0,   1.3, 0.2, -1.0,  1.0, 0.0, // Mặt sau
        1.3, 2.0, 1.0,   1.0, 1.0,   1.3, 2.0, -1.0,   0.0, 1.0,   1.3, 0.2, -1.0,   0.0, 0.0,   1.3, 0.2, 1.0,   1.0, 0.0, // Mặt phải
        -1.3, 2.0, 1.0,  1.0, 1.0,   -1.3, 2.0, -1.0,  0.0, 1.0,   -1.3, 0.2, -1.0,  0.0, 0.0,   -1.3, 0.2, 1.0,  1.0, 0.0, // Mặt trái
        1.3, 2.0, 1.0,   1.0, 1.0,   -1.3, 2.0, 1.0,   0.0, 1.0,   -1.3, 2.0, -1.0,   0.0, 0.0,   1.3, 2.0, -1.0,  1.0, 0.0, // Mặt trên
        1.3, 0.2, 1.0,   1.0, 1.0,   -1.3, 0.2, 1.0,   0.0, 1.0,   -1.3, 0.2, -1.0,   0.0, 0.0,   1.3, 0.2, -1.0,  1.0, 0.0, // Mặt dưới
    ]);

    var indices = new Uint8Array([
        0, 1, 2,   0, 2, 3,    // Mặt trước bệ cá
        4, 5, 6,   4, 6, 7,    // Mặt sau bệ cá
        8, 9, 10,  8, 10, 11,  // Mặt phải bệ cá
        12, 13, 14, 12, 14, 15, // Mặt trái bệ cá
        16, 17, 18, 16, 18, 19, // Mặt trên bệ cá
        20, 21, 22, 20, 22, 23, // Mặt dưới bệ cá

        24, 25, 26, 24, 26, 27, // Mặt trước kính bể cá
        28, 29, 30, 28, 30, 31, // Mặt sau kính bể cá
        32, 33, 34, 32, 34, 35, // Mặt phải kính bể cá
        36, 37, 38, 36, 38, 39, // Mặt trái kính bể cá
        40, 41, 42, 40, 42, 43, // Mặt trên kính bể cá
        44, 45, 46, 44, 46, 47, // Mặt dưới kính bể cá
    ]);

    var vertexTexCoordBuffer = gl.createBuffer();
    var indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vertexTexCoordBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, verticesTexCoords, gl.STATIC_DRAW);

    var FSIZE = verticesTexCoords.BYTES_PER_ELEMENT;

    // Lấy vị trí biến attribute
    var a_Position = gl.getAttribLocation(gl.program, 'a_Position');
    var a_TexCoord = gl.getAttribLocation(gl.program, 'a_TexCoord');
    gl.vertexAttribPointer(a_Position, 3, gl.FLOAT, false, FSIZE * 5, 0);
    gl.enableVertexAttribArray(a_Position);
    gl.vertexAttribPointer(a_TexCoord, 2, gl.FLOAT, false, FSIZE * 5, FSIZE * 3);
    gl.enableVertexAttribArray(a_TexCoord);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

    return indices.length;
}

function initTexturesForImage(gl, u_Sampler) {
    var texture = gl.createTexture();
    var image = new Image();

    image.onload = function () {
        loadTexture(gl, texture, u_Sampler, image);
    };

    image.src = 'da.jpg'; // Đường dẫn đến ảnh

    return texture;
}

function initTexturesForVideo(gl, u_SamplerVideo) {
    var texture = gl.createTexture();
    videoElement = document.getElementById('video');
    // Đường dẫn đến video
    videoElement.src = 'ca2.mp4';
    videoElement.autoplay = true;
    videoElement.loop = true;
    videoElement.play();
    // Khi video có dữ liệu, bind nó vào texture
    videoElement.addEventListener('canplay', function() {
        updateVideoTexture(gl, texture, u_SamplerVideo);  // Cập nhật texture
    });
    return texture;
}

function updateVideoTexture(gl, texture, videoElement) {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, videoElement);
    gl.uniform1i(u_SamplerVideo, 1);
}

function loadTexture(gl, texture, u_Sampler, image) {
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.uniform1i(u_Sampler, 0);
}
function trai() {
    direction = -1;
    isRotating = true; 
  }

  function phai() {
    direction = 1;  
    isRotating = true; 
  }

  function stopt() {
    isRotating = false; // Dừng quay
  }
