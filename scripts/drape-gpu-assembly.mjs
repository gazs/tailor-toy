// Installed in the benchmark worker. Static connectivity and rest data
// are prepared once per pattern, outside the per-solve measurements.
export function installAssembly(code) {
  self.createAssembly = async device => {
    const module = device.createShaderModule({ code });
    const info = await module.getCompilationInfo();
    for (const m of info.messages) if (m.type === 'error') throw Error('Assembly WGSL ' + m.lineNum + ' ' + m.message);
    const layout = device.createBindGroupLayout({ entries: Array.from({length: 5}, (_, binding) => ({
      binding, visibility: GPUShaderStage.COMPUTE, buffer: { type: binding < 3 ? 'read-only-storage' : 'storage' },
    })) });
    const pipelineLayout = device.createPipelineLayout({bindGroupLayouts: [layout]});
    const pipeline = entryPoint => device.createComputePipelineAsync({
      layout: pipelineLayout, compute: { module, entryPoint },
    });
    const elements = await pipeline('elements'), assemble = await pipeline('assemble');
    return (lower, sources, matrix, data) => {
      const { faces, hinges, faceSlots, hingeSlots, dinv, weight } = data;
      const nf = faces.length/3, nh = hinges.length/4, n = matrix.n;
      const count = (sources.length + n)/2;
      const index = new Int32Array(matrix.rows.length).fill(-1);
      let next = 0;
      for (const src of sources) if (src > 0) index[src-1] = next++;
      const lists = Array.from({length: count}, () => []);
      function add(slot, t, a, b, kind) {
        const dest = index[slot>>2];
        if (dest < 0) return; // zero block absent from the captured pattern
        if (slot & 1) [a,b] = [b,a];
        lists[dest].push((t<<6) | (kind<<4) | (b<<2) | a);
      }
      for (let t=0; t<nf; t++) {
        let j = 6*t;
        for (let a=0; a<3; a++) for (let b=0; b<=a; b++) add(faceSlots[j++],t,a,b,0);
      }
      for (let h=0; h<nh; h++) {
        let j = 10*h;
        if (hingeSlots[j+1] < 0) {
          for (let a=0; a<2; a++) {
            for (let b=2; b<4; b++) {
              const p = j + b*(b+1)/2;
              add(hingeSlots[p+a],h,a,a,2);
              add(hingeSlots[p+b],h,a,a,1);
            }
            add(hingeSlots[j+2*a],h,a,a,3);
          }
        } else {
          for (let a=0; a<4; a++) for (let b=0; b<=a; b++) add(hingeSlots[j++],h,a,b,1);
        }
      }
      const start = 4 + faces.length + hinges.length;
      const mesh = new Uint32Array(start + 2*count+1 + lists.reduce((a,l)=>a+l.length,0));
      mesh.set([nf,nh,count,n]);
      mesh.set(faces,4);
      mesh.set(hinges,4+faces.length);
      mesh.fill(n,start,start+count);
      for (let k=0; k<n; k++) mesh[start+index[matrix.start[k]]] = k;
      next = start + 2*count+1;
      for (let i=0; i<count; i++) {
        mesh[start+count+i] = next;
        mesh.set(lists[i],next);
        next += lists[i].length;
      }
      mesh[start+2*count] = next;
      const rest = new Float32Array(5*nf);
      for (let t=0; t<nf; t++) {
        for (let j=0;j<4;j++) rest[5*t+j] = dinv[4*t+j];
        rest[5*t+4] = weight[t];
      }
      const frame = new Float32Array(4 + 6*n + nh + count + 9*n + 2*nf);
      const storage = [mesh.byteLength, rest.byteLength, frame.byteLength, 16*(9*nf+4*nh)].map(size =>
        device.createBuffer({size, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST}));
      device.queue.writeBuffer(storage[0],0,mesh);
      device.queue.writeBuffer(storage[1],0,rest);
      const bind = device.createBindGroup({layout,entries: [...storage,lower].map((buffer,binding)=>({binding,resource:{buffer}}))});
      return {
        destroy() { for (const b of storage) b.destroy(); },
        upload(points, input) {
          frame.set(input.material);
          for (let i=0; i<points.length; i++) {
            const k = 4 + 6*Math.floor(i/3) + i%3;
            frame[k] = points[i];
            frame[k+3] = points[i] - frame[k];
          }
          frame.set(input.bend,4+6*n);
          const ext = 4 + 6*n + nh;
          frame.fill(0,ext,ext+count);
          for (const [block, value] of input.springs) if (index[block]>=0) frame[ext+index[block]] = value;
          frame.set(input.diagonal, ext+count);
          // Preserve stretch near thread onset. Subtract one before casting
          // to f32, since the transition in the fabric law is only 0.002.
          const lengths = ext+count+9*n;
          for (let t=0; t<nf; t++) {
            const a = 3*faces[3*t], b = 3*faces[3*t+1], c = 3*faces[3*t+2];
            let u = 0, v = 0;
            for (let j=0; j<3; j++) {
              const p = points[b+j]-points[a+j], q = points[c+j]-points[a+j];
              const x = p*dinv[4*t] + q*dinv[4*t+2];
              const y = p*dinv[4*t+1] + q*dinv[4*t+3];
              u += x*x;
              v += y*y;
            }
            frame[lengths+2*t] = Math.max(0,Math.sqrt(u)-1);
            frame[lengths+2*t+1] = Math.max(0,Math.sqrt(v)-1);
          }
          device.queue.writeBuffer(storage[2],0,frame);
          return frame.byteLength;
        },
        encode(encoder) {
          const pass = encoder.beginComputePass();
          pass.setBindGroup(0,bind);
          pass.setPipeline(elements);
          pass.dispatchWorkgroups(Math.ceil((nf+nh)/128));
          pass.setPipeline(assemble);
          pass.dispatchWorkgroups(Math.ceil(count/128));
          pass.end();
        },
        async check(values) {
          const size = count * 36;
          const read = device.createBuffer({size,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});
          const enc = device.createCommandEncoder();
          enc.copyBufferToBuffer(lower,0,read,0,size);
          device.queue.submit([enc.finish()]);
          await read.mapAsync(GPUMapMode.READ);
          const got = new Float32Array(read.getMappedRange());
          let err = 0, norm = 0;
          for (const src of sources) if (src>0) for (let j=0; j<9; j++) {
            const v = values[9*(src-1)+j];
            err += (got[9*index[src-1]+j]-v)**2;
            norm += v*v;
          }
          read.unmap();
          read.destroy();
          const relative = Math.sqrt(err/norm);
          if (!(relative < 1e-3)) throw Error('Relative matrix error ' + relative);
          return relative;
        },
      };
    };
  };
}
